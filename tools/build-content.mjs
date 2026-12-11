#!/usr/bin/env node
/**
 * Converts the captured pages in stardust/current/pages/ into core-block markup for the theme.
 *
 *   node tools/build-content.mjs           writes wp-theme/cinewright/content/
 *   node tools/build-content.mjs --check   fails if the files on disk differ from a fresh build
 *
 * Inputs (read only): docs/wp/inventory.json and stardust/current/pages/<slug>.html.
 * Outputs: content/manifest.json, content/testimonials.json and one content/<slug>.html per
 * importable page. Text is copied verbatim (typos included). Nothing here writes copy, dates,
 * places, prices or capacity.
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, unlinkSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as cheerio from 'cheerio';

const ROOT = resolve( dirname( fileURLToPath( import.meta.url ) ), '..' );
const PAGES = join( ROOT, 'stardust/current/pages' );
const OUT = join( ROOT, 'wp-theme/cinewright/content' );
const SITE = 'https://cinewright.com';
const CHECK = process.argv.includes( '--check' );

const inventory = JSON.parse( readFileSync( join( ROOT, 'docs/wp/inventory.json' ), 'utf8' ) ).pages;
const known = new Map( inventory.map( ( e ) => [ e.slug, e ] ) );

// ---------------------------------------------------------------------------------------------
// Rules that are about this site, not about HTML. Everything the converter drops or flags is here.
// ---------------------------------------------------------------------------------------------

/** Pages that are never imported, and why. Order of checks: home, archetype, inventory `migrate`. */
function skipReason( e ) {
	if ( e.slug === 'index' ) {
		return 'home page, rendered by the front-page template from theme mods and testimonial posts';
	}
	if ( e.archetype === 'archive' ) {
		return 'archive, rendered by the theme';
	}
	if ( e.migrate === false ) {
		if ( e.archetype === 'redirect' ) {
			return 'not a page: the live site answers this URL with the home page (inventory: migrate false)';
		}
		if ( e.archetype === 'protected' ) {
			return 'password-protected, content never captured (inventory: migrate false until the owner decides)';
		}
		return 'test page, not migrated (inventory: migrate false)';
	}
	return null;
}

/** Template per archetype. '' leaves the template alone (later tasks add these templates). */
function templateFor( e ) {
	if ( e.archetype === 'workshop' ) {
		return 'templates/workshop.php';
	}
	if ( e.archetype === 'post' ) {
		return '';
	}
	if ( e.archetype === 'calendar' ) {
		return 'templates/calendar.php';
	}
	if ( e.archetype === 'production' ) {
		return 'templates/production.php';
	}
	if ( e.archetype === 'contact' ) {
		return 'templates/contact.php';
	}
	if ( e.archetype === 'newsletter' ) {
		return '';
	}
	return 'default';
}

/** Elementor widgets that are site chrome or decoration: dropped everywhere. */
const CHROME_WIDGETS = new Set( [
	'navigation-menu', // header and section menus
	'media-carousel', // the logo strip under the header
	'spacer',
	'divider',
	'counter', // "Tom's workshops since 2002"
	'e_image_hover_effects', // old home page panels
] );

/** Text of site-wide blocks that repeat on many pages. Matched against a widget's whole text. */
const CHROME_TEXT = [
	/^©\s*COPYRIGHT/i,
	/^Tom'?s workshops since 2002$/i,
	/^Up-?Coming Workshops/i,
	/^Experiential learning in Spain, Mexico, Argentina, Maine and virtually on-line\.$/,
	/^Register soon, starts in:?$/i, // countdown label
];

/** Review reasons attached to a page by hand where the content is known to be repeated. */
const DUPLICATE_OF = {
	rearwindowseries: 'backwindow',
};

/** Pages the inventory says overlap, without repeating each other's text. Informational. */
const OVERLAPS = {
	kayaking: 'sea-kayaking-mmw',
	'sea-kayaking-mmw': 'kayaking',
};

/** The Forminator form behind the registration page, from its captured form id (data-form-id). */
const FORMINATOR = '[forminator_form id="1990"]';

// ---------------------------------------------------------------------------------------------
// Text helpers
// ---------------------------------------------------------------------------------------------

const esc = ( s ) => s.replace( /&/g, '&amp;' ).replace( /</g, '&lt;' ).replace( />/g, '&gt;' ).replace( /\[/g, '&#91;' ).replace( /\]/g, '&#93;' );
const escAttr = ( s ) => esc( s ).replace( /"/g, '&quot;' );
const squash = ( s ) => s.replace( /[ ​ \s]+/g, ' ' );
const plain = ( html ) => squash( html.replace( /<[^>]*>/g, '' ).replace( /&#9[13];/g, '' ) ).replace( /&amp;/g, '&' ).replace( /&lt;/g, '<' ).replace( /&gt;/g, '>' ).replace( /&quot;/g, '"' ).trim();

/** Block attribute JSON as WordPress serialises it. */
function attrs( obj ) {
	if ( ! obj || ! Object.keys( obj ).length ) {
		return '';
	}
	return ' ' + JSON.stringify( obj ).replace( /--/g, '\\u002d\\u002d' ).replace( /</g, '\\u003c' ).replace( />/g, '\\u003e' ).replace( /&/g, '\\u0026' );
}

const block = ( name, a, inner ) => `<!-- wp:${ name }${ attrs( a ) } -->\n${ inner }\n<!-- /wp:${ name } -->`;

// ---------------------------------------------------------------------------------------------
// One conversion run (one page)
// ---------------------------------------------------------------------------------------------

class Run {
	constructor( slug, title ) {
		this.slug = slug;
		this.title = title;
		this.review = []; // reasons that make the entry needs-review
		this.notes = []; // informational
		this.links = new Set();
	}

	flag( text ) {
		if ( ! this.review.includes( text ) ) {
			this.review.push( text );
		}
	}

	note( text ) {
		if ( ! this.notes.includes( text ) ) {
			this.notes.push( text );
		}
	}

	/** Rewrites a URL: own site becomes root-relative, tracking parameters go, others stay. */
	url( raw ) {
		let u = ( raw || '' ).trim();
		if ( ! u || u === 'undefined' || u === '#' || /^javascript:/i.test( u ) ) {
			return '';
		}
		if ( /^https?:\/\/(www\.)?cinewright\.com(?=[/?#]|$)/i.test( u ) ) {
			u = u.replace( /^https?:\/\/(www\.)?cinewright\.com/i, '' ) || '/';
			if ( u[ 0 ] !== '/' ) {
				u = '/' + u;
			}
			this.links.add( u );
		}
		return u.replace( /([?&])(utm_[a-z]+|fbclid|gclid)=[^&#]*(&|$)/gi, '$1' ).replace( /[?&]$/, '' );
	}

	/** Uploads URL as captured, never rewritten here (the importer maps it to the current site). */
	img( raw ) {
		return ( raw || '' ).trim();
	}
}

const BLOCK_TAGS = new Set( [ 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'ul', 'ol', 'blockquote', 'table', 'figure', 'hr', 'div', 'section', 'article', 'header', 'aside', 'main', 'pre', 'dl', 'details', 'iframe', 'video', 'form', 'nav', 'footer', 'picture', 'canvas' ] );
const DROP_TAGS = new Set( [ 'script', 'style', 'noscript', 'svg', 'link', 'meta', 'title', 'head', 'button', 'input', 'select', 'textarea', 'template', 'object', 'embed', 'source', 'track' ] );
const INLINE_KEEP = { strong: 'strong', b: 'strong', em: 'em', i: 'em', u: 'u', sup: 'sup', sub: 'sub' };

function convert( $, run ) {
	const self = {};

	/** Inline HTML of a list of nodes: text, links, emphasis, line breaks. Images are not handled here. */
	function inline( nodes ) {
		return tidy( inlineRaw( nodes ) );
	}

	function inlineRaw( nodes ) {
		let out = '';
		for ( const n of nodes ) {
			if ( n.type === 'text' ) {
				out += esc( squash( n.data ) );
			} else if ( n.type === 'tag' ) {
				const t = n.name.toLowerCase();
				if ( t === 'br' ) {
					out += '<br>';
				} else if ( INLINE_KEEP[ t ] ) {
					const inner = inlineRaw( n.children || [] );
					out += plain( inner ) === '' ? inner : `<${ INLINE_KEEP[ t ] }>${ inner }</${ INLINE_KEEP[ t ] }>`;
				} else if ( t === 'a' ) {
					const href = run.url( $( n ).attr( 'href' ) );
					const inner = inlineRaw( n.children || [] );
					out += href && plain( inner ) !== '' ? `<a href="${ escAttr( href ) }">${ inner }</a>` : inner;
				} else if ( DROP_TAGS.has( t ) || t === 'img' || t === 'iframe' || t === 'form' ) {
					// not inline content
				} else {
					out += inlineRaw( n.children || [] );
				}
			}
		}
		return out;
	}

	function tidy( html ) {
		return html
			.replace( /\s*<br>\s*/g, '<br>' )
			.replace( /^(<br>)+|(<br>)+$/g, '' )
			.replace( /(<br>){3,}/g, '<br><br>' )
			.replace( /\s{2,}/g, ' ' )
			.trim();
	}

	const empty = ( html ) => plain( html ) === '';

	function paragraph( html ) {
		if ( empty( html ) ) {
			return [];
		}
		if ( /\bjQuery\s*\(|\bfunction\s*\(|\$\(\s*(window|document|['\u2018])/.test( plain( html ) ) ) {
			run.flag( 'pasted script text: a paragraph that looked like script was dropped' );
			return [];
		}
		return [ block( 'paragraph', null, `<p>${ html }</p>` ) ];
	}

	function heading( level, html ) {
		html = tidy( html.replace( /<br>/g, ' ' ) );
		if ( empty( html ) ) {
			return [];
		}
		if ( level === 1 ) {
			if ( plain( html ).toLowerCase() === run.title.toLowerCase() ) {
				return []; // the theme prints the page title as the h1
			}
			level = 2;
		}
		return [ block( 'heading', level === 2 ? null : { level }, `<h${ level } class="wp-block-heading">${ html }</h${ level }>` ) ];
	}

	/** A link to one video: YouTube watch?v=, youtu.be/id, /embed/id, /shorts/id; Vimeo vimeo.com/digits, player.vimeo.com/video/digits. */
	function isVideoUrl( u ) {
		return /^https?:\/\/(?:www\.|m\.)?(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=[\w-]{6,}|embed\/[\w-]{6,}|shorts\/[\w-]{6,})|youtu\.be\/[\w-]{6,}|vimeo\.com\/\d+|player\.vimeo\.com\/video\/\d+)/i.test( u );
	}

	function imageBlock( src, alt, w, h, href, caption ) {
		src = run.img( src );
		if ( ! src || /^data:/i.test( src ) ) {
			return [];
		}
		const dims = ( w ? ` width="${ w }"` : '' ) + ( h ? ` height="${ h }"` : '' );
		let img = `<img src="${ escAttr( src ) }" alt="${ escAttr( alt || '' ) }"${ dims }/>`;
		const link = run.url( href || '' );
		const a = { sizeSlug: 'large', linkDestination: link ? 'custom' : 'none' };
		if ( link ) {
			// A linked image with no captured alt text has no name. For a link to one video, the theme interface wording
			// "Watch the video" (not captured wording) becomes the image's alt, which is valid core/image output and names the
			// link; the manifest lists it for the owner to review. For any other link the owner has to supply the text.
			if ( ! alt ) {
				if ( isVideoUrl( link ) ) {
					img = `<img src="${ escAttr( src ) }" alt="Watch the video"${ dims }/>`;
					run.notes.push( `generated alt text, owner to review: "Watch the video" on the image linking to ${ link }` );
				} else {
					run.notes.push( `linked image with no alt text: ${ link }` );
				}
			}
			img = `<a href="${ escAttr( link ) }">${ img }</a>`;
		}
		const cap = caption && ! empty( caption ) ? `<figcaption class="wp-element-caption">${ caption }</figcaption>` : '';
		return [ block( 'image', a, `<figure class="wp-block-image size-large">${ img }${ cap }</figure>` ) ];
	}

	function imageFrom( el ) {
		const $i = $( el );
		const src = $i.attr( 'data-src' ) || $i.attr( 'data-lazy-src' ) || $i.attr( 'src' ) || '';
		return { src, alt: $i.attr( 'alt' ) || '', w: $i.attr( 'width' ) || '', h: $i.attr( 'height' ) || '' };
	}

	/** Splits an inline run on images. `a` elements that wrap only an image become a linked image. */
	function runBlocks( nodes ) {
		const out = [];
		let buf = [];
		const flush = () => {
			if ( buf.length ) {
				out.push( ...paragraph( inline( buf ) ) );
				buf = [];
			}
		};
		for ( const n of nodes ) {
			if ( n.type === 'tag' && n.name === 'img' ) {
				flush();
				const i = imageFrom( n );
				out.push( ...imageBlock( i.src, i.alt, i.w, i.h ) );
			} else if ( n.type === 'tag' && n.name === 'a' && $( n ).find( 'img' ).length && plain( $( n ).text() ) === '' ) {
				flush();
				const i = imageFrom( $( n ).find( 'img' ).first()[ 0 ] );
				out.push( ...imageBlock( i.src, i.alt, i.w, i.h, $( n ).attr( 'href' ) ) );
			} else if ( n.type === 'tag' && ( n.name === 'span' || n.name === 'font' ) && $( n ).find( 'img' ).length ) {
				flush();
				out.push( ...runBlocks( n.children || [] ) );
			} else {
				buf.push( n );
			}
		}
		flush();
		return out;
	}

	function videoUrl( raw ) {
		if ( ! raw ) {
			return '';
		}
		let m = raw.match( /player\.vimeo\.com\/video\/(\d+)(?:[^#]*[?&]h=([0-9a-f]+))?/i );
		if ( m ) {
			return `https://vimeo.com/${ m[ 1 ] }${ m[ 2 ] ? '/' + m[ 2 ] : '' }`;
		}
		m = raw.match( /vimeo\.com\/(\d+)(?:\/([0-9a-f]+))?/i );
		if ( m ) {
			return `https://vimeo.com/${ m[ 1 ] }${ m[ 2 ] ? '/' + m[ 2 ] : '' }`;
		}
		m = raw.match( /youtube\.com\/embed\/([\w-]{6,})/i ) || raw.match( /youtu\.be\/([\w-]{6,})/i ) || raw.match( /youtube\.com\/watch\?v=([\w-]{6,})/i );
		if ( m ) {
			return `https://www.youtube.com/watch?v=${ m[ 1 ] }`;
		}
		return '';
	}

	const videoPara = ( url ) => ( url ? [ block( 'paragraph', null, `<p>${ escAttr( url ) }</p>` ) ] : [] );

	function list( el ) {
		const ordered = el.name === 'ol';
		const items = [];
		$( el ).children( 'li' ).each( ( i, li ) => {
			const nested = [];
			const nodes = ( li.children || [] ).filter( ( c ) => {
				if ( c.type === 'tag' && ( c.name === 'ul' || c.name === 'ol' ) ) {
					nested.push( c );
					return false;
				}
				return true;
			} );
			const html = inline( nodes );
			if ( empty( html ) && ! nested.length ) {
				return;
			}
			const sub = nested.map( ( c ) => list( c ) ).join( '' );
			items.push( block( 'list-item', null, `<li>${ html }${ sub }</li>` ) );
		} );
		if ( ! items.length ) {
			return '';
		}
		const tag = ordered ? 'ol' : 'ul';
		return block( 'list', ordered ? { ordered: true } : null, `<${ tag } class="wp-block-list">${ items.join( '' ) }</${ tag }>` );
	}

	function table( el ) {
		const rows = [];
		let head = [];
		$( el ).find( 'tr' ).each( ( i, tr ) => {
			const cells = $( tr ).children( 'th,td' ).map( ( j, c ) => ( { tag: c.name, html: inline( c.children || [] ) } ) ).get();
			if ( ! cells.length ) {
				return;
			}
			if ( $( tr ).parent().is( 'thead' ) || ( ! head.length && ! rows.length && cells.every( ( c ) => c.tag === 'th' ) ) ) {
				head = cells;
			} else {
				rows.push( cells );
			}
		} );
		if ( ! head.length && ! rows.length ) {
			return [];
		}
		const tr = ( cells, t ) => `<tr>${ cells.map( ( c ) => `<${ t }>${ c.html }</${ t }>` ).join( '' ) }</tr>`;
		const inner = ( head.length ? `<thead>${ tr( head, 'th' ) }</thead>` : '' ) + `<tbody>${ rows.map( ( r ) => tr( r, 'td' ) ).join( '' ) }</tbody>`;
		return [ block( 'table', null, `<figure class="wp-block-table"><table>${ inner }</table></figure>` ) ];
	}

	function quote( el ) {
		let cite = '';
		const kids = ( el.children || [] ).filter( ( c ) => {
			if ( c.type === 'tag' && c.name === 'cite' ) {
				cite = inline( c.children || [] );
				return false;
			}
			return true;
		} );
		const inner = nodes( kids ).join( '\n\n' );
		if ( ! inner ) {
			return [];
		}
		return [ block( 'quote', null, `<blockquote class="wp-block-quote">${ inner }${ cite ? `<cite>${ cite }</cite>` : '' }</blockquote>` ) ];
	}

	/** Block-level conversion of a list of sibling nodes. Returns block strings. */
	function nodes( list_ ) {
		const out = [];
		let run_ = [];
		const flush = () => {
			if ( run_.length ) {
				out.push( ...runBlocks( run_ ) );
				run_ = [];
			}
		};
		for ( const n of list_ ) {
			if ( n.type === 'text' ) {
				run_.push( n );
				continue;
			}
			if ( n.type !== 'tag' ) {
				continue;
			}
			const t = n.name.toLowerCase();
			if ( DROP_TAGS.has( t ) ) {
				continue;
			}
			if ( ! BLOCK_TAGS.has( t ) ) {
				run_.push( n ); // inline element or img
				continue;
			}
			flush();
			if ( /^h[1-6]$/.test( t ) ) {
				out.push( ...heading( Number( t[ 1 ] ), inline( n.children || [] ) ) );
			} else if ( t === 'p' ) {
				out.push( ...runBlocks( n.children || [] ) );
			} else if ( t === 'ul' || t === 'ol' ) {
				const l = list( n );
				if ( l ) {
					out.push( l );
				}
			} else if ( t === 'blockquote' ) {
				out.push( ...quote( n ) );
			} else if ( t === 'table' ) {
				out.push( ...table( n ) );
			} else if ( t === 'hr' ) {
				out.push( block( 'separator', null, '<hr class="wp-block-separator has-alpha-channel-opacity"/>' ) );
			} else if ( t === 'figure' ) {
				const $f = $( n );
				const ifr = $f.find( 'iframe' ).first().attr( 'src' );
				if ( ifr ) {
					out.push( ...videoPara( videoUrl( ifr ) ) );
				} else if ( $f.find( 'img' ).length ) {
					const i = imageFrom( $f.find( 'img' ).first()[ 0 ] );
					const cap = inline( $f.children( 'figcaption' ).first().contents().toArray() );
					out.push( ...imageBlock( i.src, i.alt, i.w, i.h, $f.find( 'a' ).first().attr( 'href' ), cap ) );
				}
			} else if ( t === 'iframe' ) {
				const v = videoUrl( $( n ).attr( 'src' ) );
				if ( v ) {
					out.push( ...videoPara( v ) );
				} else {
					run.flag( 'iframe with no block equivalent was dropped' );
				}
			} else if ( t === 'video' ) {
				const src = $( n ).attr( 'src' ) || $( n ).find( 'source' ).attr( 'src' );
				if ( src ) {
					out.push( block( 'video', null, `<figure class="wp-block-video"><video controls src="${ escAttr( src ) }"></video></figure>` ) );
				}
			} else if ( t === 'form' ) {
				run.flag( 'form: has a form, which has no block equivalent' );
			} else if ( t === 'nav' || t === 'footer' || t === 'canvas' ) {
				// page chrome
			} else {
				// div, section, article, header, aside, main, pre, dl, details, picture
				const kids = n.children || [];
				const hasBlock = kids.some( ( c ) => c.type === 'tag' && ( BLOCK_TAGS.has( c.name.toLowerCase() ) || ( c.name === 'a' && $( c ).find( 'img' ).length ) ) );
				if ( hasBlock || kids.some( ( c ) => c.type === 'tag' && c.name === 'img' ) ) {
					out.push( ...nodes( kids ) );
				} else {
					out.push( ...runBlocks( kids ) );
				}
			}
		}
		flush();
		return out;
	}

	self.nodes = nodes;
	self.inline = inline;
	self.heading = heading;
	self.paragraph = paragraph;
	self.imageBlock = imageBlock;
	self.imageFrom = imageFrom;
	self.videoUrl = videoUrl;
	self.videoPara = videoPara;
	self.empty = empty;
	self.list = list;
	return self;
}

// ---------------------------------------------------------------------------------------------
// Elementor widgets
// ---------------------------------------------------------------------------------------------

function elementorPage( $, root, run, c ) {
	const out = [];
	const widgets = root.find( '[data-widget_type]' ).filter( ( i, el ) => $( el ).parents( '[data-widget_type]' ).length === 0 ).toArray();

	for ( const el of widgets ) {
		const $w = $( el );
		const type = String( $w.attr( 'data-widget_type' ) ).split( '.' )[ 0 ];
		const text = squash( $w.text() ).trim();

		if ( CHROME_WIDGETS.has( type ) ) {
			continue;
		}
		if ( CHROME_TEXT.some( ( re ) => re.test( text ) ) ) {
			continue;
		}
		const box = $w.find( '.elementor-widget-container' ).first();
		const body = box.length ? box : $w;

		switch ( type ) {
			case 'heading': {
				const h = body.find( 'h1,h2,h3,h4,h5,h6' ).first();
				if ( h.length ) {
					out.push( ...c.heading( Number( h[ 0 ].name[ 1 ] ), c.inline( h[ 0 ].children || [] ) ) );
				} else {
					out.push( ...c.paragraph( c.inline( body[ 0 ].children || [] ) ) );
				}
				break;
			}
			case 'animated-headline': {
				// Rotating text: the captured headline, as a heading.
				const h = body.find( 'h1,h2,h3,h4,h5,h6' ).first();
				if ( h.length ) {
					out.push( ...c.heading( Number( h[ 0 ].name[ 1 ] ), c.inline( h[ 0 ].children || [] ) ) );
				}
				break;
			}
			case 'text-editor':
				out.push( ...c.nodes( body[ 0 ].children || [] ) );
				break;
			case 'image': {
				const im = body.find( 'img' ).first();
				if ( ! im.length ) {
					break;
				}
				const i = c.imageFrom( im[ 0 ] );
				const href = body.find( 'a' ).first().attr( 'href' );
				// The header logo, linked to the home page.
				if ( /Cinewright-logo-practice/i.test( i.src ) ) {
					break;
				}
				const cap = body.find( 'figcaption' ).first();
				out.push( ...c.imageBlock( i.src, i.alt, i.w, i.h, href, cap.length ? c.inline( cap[ 0 ].children || [] ) : '' ) );
				break;
			}
			case 'image-carousel': {
				const hrefs = $w.find( 'a' ).map( ( j, a ) => $( a ).attr( 'href' ) ).get();
				// The carousel of workshop cards that closes many pages: every slide links to the calendar.
				if ( hrefs.length && hrefs.every( ( h ) => /cinewright\.com\/calendar\/?$/.test( h ) ) ) {
					break;
				}
				const seen = new Set();
				const imgs = [];
				$w.find( 'img' ).each( ( j, im ) => {
					const i = c.imageFrom( im );
					if ( i.src && ! seen.has( i.src ) ) {
						seen.add( i.src );
						imgs.push( i );
					}
				} );
				if ( imgs.length ) {
					const inner = imgs.map( ( i ) => c.imageBlock( i.src, i.alt, '', '' )[ 0 ] ).filter( Boolean ).join( '' );
					out.push( block( 'gallery', { linkTo: 'none' }, `<figure class="wp-block-gallery has-nested-images columns-default is-cropped">${ inner }</figure>` ) );
					run.flag( `carousel: image carousel (${ imgs.length } images) converted to a static gallery` );
				}
				break;
			}
			case 'video': {
				const settings = safeJson( $w.attr( 'data-settings' ) );
				const lightbox = safeJson( $w.find( '[data-elementor-lightbox]' ).first().attr( 'data-elementor-lightbox' ) );
				const mp4 = $w.find( 'video' ).attr( 'src' ) || $w.find( 'video source' ).attr( 'src' );
				const v = c.videoUrl( $w.find( 'iframe' ).first().attr( 'src' ) ) || c.videoUrl( lightbox.url ) || c.videoUrl( settings.youtube_url || settings.vimeo_url );
				if ( v ) {
					out.push( ...c.videoPara( v ) );
				} else if ( mp4 ) {
					out.push( block( 'video', null, `<figure class="wp-block-video"><video controls src="${ escAttr( mp4 ) }"></video></figure>` ) );
				} else {
					run.flag( 'video: no usable video URL was captured' );
				}
				break;
			}
			case 'button': {
				const a = body.find( 'a' ).first();
				const label = squash( body.find( '.elementor-button-text' ).first().text() || a.text() ).trim();
				const href = run.url( a.attr( 'href' ) );
				if ( ! label ) {
					break;
				}
				if ( ! href ) {
					run.flag( `button without a link was dropped: "${ label }"` );
					break;
				}
				out.push( block( 'buttons', null, `<div class="wp-block-buttons">${ block( 'button', null, `<div class="wp-block-button"><a class="wp-block-button__link wp-element-button" href="${ escAttr( href ) }">${ esc( label ) }</a></div>` ) }</div>` ) );
				break;
			}
			case 'eael-dual-color-header': {
				const h = body.find( 'h1,h2,h3,h4,h5,h6' ).first();
				if ( h.length ) {
					out.push( ...c.heading( Number( h[ 0 ].name[ 1 ] ), c.inline( h[ 0 ].children || [] ) ) );
				}
				const sub = body.find( '.subtext' ).first();
				if ( sub.length ) {
					out.push( ...c.nodes( sub[ 0 ].children || [] ) );
				}
				break;
			}
			case 'alert': {
				const t = squash( body.find( '.elementor-alert-title' ).text() ).trim();
				const d = squash( body.find( '.elementor-alert-description' ).text() ).trim();
				out.push( ...c.paragraph( ( t ? `<strong>${ esc( t ) }</strong> ` : '' ) + esc( d ) ) );
				break;
			}
			case 'testimonial': {
				const content = body.find( '.elementor-testimonial-content' ).first();
				const name = squash( body.find( '.elementor-testimonial-name' ).first().text() ).trim();
				const job = squash( body.find( '.elementor-testimonial-job' ).first().text() ).trim();
				const cite = [ name, job ].filter( Boolean ).map( esc ).join( '<br>' );
				if ( content.length && squash( content.text() ).trim() ) {
					const inner = c.nodes( content[ 0 ].children || [] ).join( '\n\n' );
					out.push( block( 'quote', null, `<blockquote class="wp-block-quote">${ inner }${ cite ? `<cite>${ cite }</cite>` : '' }</blockquote>` ) );
				} else if ( cite ) {
					// Name and role only: they belong to the text just above it.
					out.push( ...c.paragraph( cite ) );
				}
				break;
			}
			case 'icon-list': {
				// Social links and the text-message call to action repeat on every page; the theme has its own.
				const items = $w.find( 'li' ).filter( ( j, li ) => {
					const label = squash( $( li ).text() ).trim();
					const href = $( li ).find( 'a' ).attr( 'href' ) || '';
					return label && ! /^(facebook|instagram)$/i.test( label ) && ! /^sms:/i.test( href ) && ! /^text me$/i.test( label );
				} );
				if ( items.length ) {
					const ul = $( '<ul></ul>' );
					items.each( ( j, li ) => ul.append( $( li ).clone() ) );
					out.push( c.list( ul[ 0 ] ) );
				}
				break;
			}
			case 'eael-countdown':
				run.flag( 'countdown: the page has a countdown (dropped; target date is in the past or unknown)' );
				break;
			case 'form': {
				const name = $w.find( 'form' ).attr( 'name' ) || '';
				run.flag( `form: Elementor form${ name ? ` "${ name }"` : '' } (not importable; the theme has its own forms)` );
				break;
			}
			case 'shortcode': {
				if ( $w.find( 'form[id^="forminator-module"]' ).length ) {
					out.push( block( 'shortcode', null, FORMINATOR ) );
					run.flag( 'keeps Forminator payment form; import by hand' );
				} else if ( $w.find( '.owl-carousel, .sa_owl_theme' ).length ) {
					// The slides are quotes: keep their text, one quote block per slide.
					$w.find( '.owl-item:not(.cloned) blockquote' ).each( ( j, bq ) => {
						out.push( ...c.nodes( [ bq ] ) );
					} );
					run.flag( 'slider: Slide Anything testimonial slider converted to static quotes (shortcode id not recoverable from the capture)' );
				} else {
					run.flag( 'shortcode: a shortcode widget with no recoverable shortcode' );
				}
				break;
			}
			case 'tabs':
			case 'accordion':
			case 'toggle':
				run.flag( `${ type }: tabs or accordion has no block equivalent` );
				break;
			default:
				if ( text ) {
					run.flag( `widget "${ type }" has no converter; its text was dropped` );
				}
		}
	}
	return out;
}

function safeJson( s ) {
	try {
		return JSON.parse( s || '{}' ) || {};
	} catch {
		return {};
	}
}

// ---------------------------------------------------------------------------------------------
// Per-page entry
// ---------------------------------------------------------------------------------------------

const looksLikeCss = ( s ) => /[{}]/.test( s ) && /:[^;]*;/.test( s ) && ! /[.!?]\s*$/.test( s.replace( /\}\s*$/, '' ) ) || /^\s*(\/\*|@media|@import|\*,|:root|html\s*\{|body\s*\{)/.test( s );

function rootFor( $, e ) {
	const wp = $( '[data-elementor-type="wp-page"]' );
	if ( wp.length ) {
		return { kind: 'elementor', root: wp };
	}
	const art = $( 'article.single-page-article, article[id^="post-"]' ).first();
	if ( art.length ) {
		return { kind: 'article', root: art };
	}
	return { kind: 'raw', root: $( 'body' ) };
}

function buildEntry( e ) {
	const title = e.title.replace( /\s+-\s+Cinewright$/, '' );
	const file = join( PAGES, `${ e.slug }.html` );
	const $ = cheerio.load( readFileSync( file, 'utf8' ) );
	const run = new Run( e.slug, title );
	const c = convert( $, run );
	const { kind, root } = rootFor( $, e );
	let blocks;

	if ( kind === 'elementor' ) {
		blocks = elementorPage( $, root, run, c );
	} else if ( kind === 'article' ) {
		const art = root.clone();
		art.find( 'header, .post-thumbnail, .thumbnail, .entry-thumbnail' ).remove();
		art.find( 'script,style' ).remove();
		// Post: the featured image sits in a separate div after the content.
		const kids = art.children().toArray();
		const content = art.find( '.entry-content' ).first();
		const thumb = art.find( 'img[alt^="You are currently viewing"]' );
		if ( thumb.length ) {
			run.note( `featured image ${ thumb.attr( 'src' ) } is not imported; set it by hand` );
			thumb.closest( 'div' ).remove();
		}
		blocks = c.nodes( content.length ? content[ 0 ].children || [] : kids.flatMap( ( k ) => ( k.name === 'div' ? k.children || [] : [ k ] ) ) );
		if ( ! content.length && e.slug === 'dancing-in-the-streets' ) {
			blocks = c.nodes( art.contents().toArray() );
		}
	} else {
		// A page built from pasted HTML: CSS shows as text, so drop paragraphs that are CSS.
		root.find( 'p' ).each( ( i, p ) => {
			if ( looksLikeCss( squash( $( p ).text() ) ) ) {
				$( p ).remove();
			}
		} );
		root.find( 'p' ).filter( ( i, p ) => squash( $( p ).text() ).trim() === '' && $( p ).find( 'img,a' ).length === 0 ).remove();
		blocks = c.nodes( root[ 0 ].children || [] );
		run.flag( 'raw HTML: pasted custom HTML and CSS (own palette and fonts), converted best-effort' );
		root.find( 'a[href^="mailto:"]' ).length && run.note( 'contains a mailto link to a staff address (kept as captured)' );
	}

	// A bare shortcode as the whole body.
	const bodyText = squash( root.text() ).trim();
	if ( /^\[[a-z0-9_-]+( [^\]]*)?\]$/i.test( bodyText ) ) {
		blocks = [ block( 'shortcode', null, bodyText ) ];
		run.flag( `shortcode: the body is the literal text ${ bodyText } and no plugin provides it` );
	}

	blocks = blocks.filter( Boolean );

	// Video-only splash.
	const textual = blocks.filter( ( b ) => /^<!-- wp:(paragraph|heading|list|quote|table)/.test( b ) );
	if ( blocks.length && ! textual.length && blocks.every( ( b ) => /^<!-- wp:(video|buttons)/.test( b ) ) ) {
		run.flag( 'video-only splash: no text on the page' );
	}
	if ( ! blocks.length ) {
		run.flag( 'no content could be converted' );
	}

	// Summary: first paragraph, only when it is one captured sentence with no dates or prices.
	let summary = null;
	if ( e.archetype === 'workshop' ) {
		const first = blocks.findIndex( ( b ) => b.startsWith( '<!-- wp:paragraph' ) );
		if ( first >= 0 ) {
			const text = plain( blocks[ first ] );
			if ( isSentence( text ) && ! /<a |<br>/.test( blocks[ first ] ) ) {
				summary = text;
				blocks.splice( first, 1 );
			}
		}
	}

	// Dead internal links.
	for ( const href of run.links ) {
		const path = href.split( /[?#]/ )[ 0 ];
		if ( path === '/' || path.startsWith( '/wp-content/' ) ) {
			continue;
		}
		const slash = path.endsWith( '/' ) ? path : `${ path }/`;
		const valid = inventory.some( ( p ) => new URL( p.url ).pathname === slash && ! p.url.includes( '?' ) );
		if ( ! valid ) {
			run.flag( `dead internal link: ${ href } (no such page in the inventory)` );
		}
	}

	return { run, blocks, summary, title };
}

function isSentence( t ) {
	if ( t.length < 25 || t.length > 300 || ! /[.!?]["')”’]*$/.test( t ) ) {
		return false;
	}
	if ( /[.!?]["')”’]*\s+["(“]?[A-Z]/.test( t ) ) {
		return false; // more than one sentence
	}
	if ( /[$€£]|\b(19|20)\d\d\b|\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d/i.test( t ) || /\d+\s*(day|week|month)s?\b/i.test( t ) ) {
		return false;
	}
	return true;
}

// ---------------------------------------------------------------------------------------------
// Testimonials from the home page
// ---------------------------------------------------------------------------------------------

function testimonials() {
	const $ = cheerio.load( readFileSync( join( PAGES, 'index.html' ), 'utf8' ) );
	const root = $( '[data-elementor-type="wp-page"]' );
	const quotes = [];
	const videos = [];
	let inProof = false;
	root.find( '[data-widget_type]' ).each( ( i, el ) => {
		const $w = $( el );
		const type = String( $w.attr( 'data-widget_type' ) ).split( '.' )[ 0 ];
		const text = squash( $w.text() ).trim();
		if ( type === 'animated-headline' && /^Testimonials from our students$/.test( text ) ) {
			inProof = true;
			return;
		}
		if ( ! inProof ) {
			return;
		}
		if ( type === 'text-editor' ) {
			const paras = $w.find( 'p' ).map( ( j, p ) => squash( $( p ).text() ).trim() ).get().filter( Boolean );
			quotes.push( { quote: paras.join( '\n\n' ), attribution: '' } );
		} else if ( type === 'heading' && quotes.length && ! quotes[ quotes.length - 1 ].attribution ) {
			if ( ! /^Tom's workshops/.test( text ) && ! /COPYRIGHT/.test( text ) ) {
				quotes[ quotes.length - 1 ].attribution = text;
			}
		} else if ( type === 'video' ) {
			const settings = safeJson( $w.attr( 'data-settings' ) );
			const m = String( $w.find( 'iframe' ).attr( 'src' ) || '' ).match( /player\.vimeo\.com\/video\/(\d+)/ );
			if ( m ) {
				videos.push( { vimeo_id: m[ 1 ], url: `https://vimeo.com/${ m[ 1 ] }`, poster: settings.image_overlay && settings.image_overlay.url ? settings.image_overlay.url : null } );
			}
		}
	} );
	// Quote and video sit side by side on the live page, but the captured poster names are not the
	// quoted students' names, so the pairing is not asserted: quotes and videos are separate items.
	const items = [];
	for ( const q of quotes.filter( ( x ) => x.quote && x.attribution ) ) {
		items.push( { title: q.attribution, quote: q.quote, attribution: q.attribution, vimeo_id: '', poster: null } );
	}
	for ( const v of videos ) {
		items.push( { title: v.url, quote: '', attribution: '', vimeo_id: v.vimeo_id, poster: v.poster } );
	}
	return items;
}

// ---------------------------------------------------------------------------------------------
// Heading levels: the theme prints the page title as the h1, so a page's first heading is an h2 and no level may
// skip one. The captured pages use heading tags for looks (an h6 straight after an h2, an h3 before any h2). The
// outline is kept (a deeper heading stays under the heading before it) and only the number changes; the words do not.
// ---------------------------------------------------------------------------------------------

function normaliseHeadings( markup ) {
	const stack = []; // { orig, level }
	return markup.replace( /<!-- wp:heading(?: \{[^}]*\})? -->\n<h([1-6])([^>]*)>([\s\S]*?)<\/h\1>/g, ( all, tag, attrs, inner ) => {
		const orig = Number( tag );
		while ( stack.length && stack[ stack.length - 1 ].orig >= orig ) {
			stack.pop();
		}
		const level = stack.length ? stack[ stack.length - 1 ].level + 1 : 2;
		stack.push( { orig, level } );
		return `<!-- wp:heading${ level === 2 ? '' : ` {"level":${ level }}` } -->\n<h${ level }${ attrs }>${ inner }</h${ level }>`;
	} );
}

// ---------------------------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------------------------

const built = new Map();
const manifest = [];

for ( const e of inventory ) {
	const reason = skipReason( e );
	if ( reason ) {
		manifest.push( { slug: e.slug, title: e.title.replace( /\s+-\s+Cinewright$/, '' ), post_type: e.archetype === 'post' ? 'post' : 'page', template: '', file: null, meta: {}, status: 'skip', issues: [ reason ] } );
		if ( e.slug === 'index' ) {
			built.set( e.slug, buildEntry( e ) ); // only to detect copies of the old home page
		}
		continue;
	}
	built.set( e.slug, buildEntry( e ) );
}

/** Paragraph-level overlap between two pages, 0 to 1 of the smaller page. */
function overlap( a, b ) {
	const set = ( bl ) => new Set( bl.map( plain ).filter( ( t ) => t.length > 40 ) );
	const A = set( a );
	const B = set( b );
	const small = Math.min( A.size, B.size );
	if ( small < 2 ) {
		return 0;
	}
	let n = 0;
	for ( const t of A ) {
		if ( B.has( t ) ) {
			n += 1;
		}
	}
	return n / small;
}

const slugs = [ ...built.keys() ];
const dups = new Map();
for ( let i = 0; i < slugs.length; i++ ) {
	for ( let j = i + 1; j < slugs.length; j++ ) {
		if ( overlap( built.get( slugs[ i ] ).blocks, built.get( slugs[ j ] ).blocks ) >= 0.6 ) {
			const [ x, y ] = [ slugs[ i ], slugs[ j ] ];
			// The later-listed page is the copy, unless a rule says otherwise.
			const copy = DUPLICATE_OF[ x ] === y ? x : DUPLICATE_OF[ y ] === x ? y : y;
			const orig = copy === x ? y : x;
			if ( ! dups.has( copy ) ) {
				dups.set( copy, orig );
			}
		}
	}
}

const files = new Map();
for ( const e of inventory ) {
	if ( skipReason( e ) ) {
		continue;
	}
	const { run, blocks, summary, title } = built.get( e.slug );
	if ( dups.has( e.slug ) ) {
		const of = dups.get( e.slug );
		run.flag( `duplicated content: repeats the text of ${ of === 'index' ? 'the old home page (/)' : `/${ of }/` }` );
	}
	if ( OVERLAPS[ e.slug ] ) {
		run.flag( `overlaps /${ OVERLAPS[ e.slug ] }/; owner decides which to keep` );
	}
	const issues = [ ...run.review ];
	const tpl = templateFor( e );
	if ( e.archetype === 'newsletter' ) {
		issues.push( 'template assigned by the theme' );
	}
	if ( e.archetype === 'calendar' ) {
		run.review.push( 'calendar' );
		issues.push( 'calendar template lists workshops; captured entries are past and need entering as workshop details' );
	}
	issues.push( ...run.notes );
	const meta = {};
	if ( summary ) {
		meta._cw_summary = summary;
	}
	if ( e.archetype === 'workshop' && e.past === true ) {
		meta._cw_status = 'past';
	}
	const file = `${ e.slug }.html`;
	files.set( file, normaliseHeadings( blocks.join( '\n\n' ) ) + '\n' );
	manifest.push( {
		slug: e.slug,
		title,
		post_type: e.archetype === 'post' ? 'post' : 'page',
		template: tpl,
		file,
		meta,
		status: run.review.length ? 'needs-review' : 'ready',
		issues,
	} );
}

// Keep the manifest in inventory order.
const order = new Map( inventory.map( ( e, i ) => [ e.slug, i ] ) );
manifest.sort( ( a, b ) => order.get( a.slug ) - order.get( b.slug ) );

const outputs = new Map( files );
outputs.set( 'manifest.json', JSON.stringify( manifest, null, '\t' ) + '\n' );
outputs.set( 'testimonials.json', JSON.stringify( testimonials(), null, '\t' ) + '\n' );

if ( CHECK ) {
	let bad = 0;
	for ( const [ name, text ] of outputs ) {
		const p = join( OUT, name );
		if ( ! existsSync( p ) || readFileSync( p, 'utf8' ) !== text ) {
			console.error( `content/${ name } is out of date` );
			bad += 1;
		}
	}
	process.exit( bad ? 1 : 0 );
}

mkdirSync( OUT, { recursive: true } );
for ( const f of readdirSync( OUT ) ) {
	if ( ! outputs.has( f ) && /\.(html|json)$/.test( f ) ) {
		unlinkSync( join( OUT, f ) );
	}
}
for ( const [ name, text ] of outputs ) {
	writeFileSync( join( OUT, name ), text );
}

const counts = { ready: 0, 'needs-review': 0, skip: 0 };
manifest.forEach( ( m ) => counts[ m.status ]++ );
console.log( `content: ${ manifest.length } entries (${ counts.ready } ready, ${ counts[ 'needs-review' ] } needs-review, ${ counts.skip } skip), ${ files.size } files` );
