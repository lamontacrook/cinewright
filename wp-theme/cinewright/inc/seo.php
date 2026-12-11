<?php
/**
 * Document head: title, canonical link, meta description, Open Graph and Twitter card, robots.
 *
 * Theme-only mode (no SEO plugin, see cw_seo_plugin_active()): the theme prints every tag below,
 * exactly once, from cw_print_seo_head() on `wp_head` priority 5 (the JSON-LD follows at 20), and
 * shapes the document title and the robots meta. With an SEO plugin active the theme prints and
 * changes nothing here: the plugin owns the head. Core's own `<title>`, robots and (on singular
 * pages) canonical output are left alone in that case.
 *
 * Descriptions never contain invented copy: they come from the page's own excerpt, summary or
 * text, and from the captured home standfirst. A page with nothing usable has no description tag.
 *
 * @package cinewright
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Plain text from markup: tags removed, entities decoded, white space collapsed. For titles and
 * names, which are never searched for shortcodes: "[Sold out] Spain" stays as it is.
 *
 * @param mixed $value Markup or text.
 */
function cw_seo_plain( $value ): string {
	$value = is_scalar( $value ) ? (string) $value : '';
	$value = wp_strip_all_tags( $value );
	$value = html_entity_decode( $value, ENT_QUOTES, 'UTF-8' );
	return trim( (string) preg_replace( '/\s+/u', ' ', $value ) );
}

/**
 * Plain text from body-derived markup (content, excerpts, summaries): shortcodes and shortcode-like
 * tokens removed as well, then as cw_seo_plain().
 *
 * @param mixed $value Markup or text.
 */
function cw_seo_text( $value ): string {
	$value = is_scalar( $value ) ? (string) $value : '';
	$value = strip_shortcodes( $value );
	$value = wp_strip_all_tags( $value );
	$value = html_entity_decode( $value, ENT_QUOTES, 'UTF-8' );
	// Shortcodes that are not registered (a plugin was removed) stay in the text; drop their tags.
	$value = (string) preg_replace( '/\[\/?[A-Za-z_][\w-]*(?:\s[^\]]*)?\]/u', '', $value );
	return trim( (string) preg_replace( '/\s+/u', ' ', $value ) );
}

/**
 * Keeps a description short: text of up to 160 characters stays as it is; longer text is cut at the
 * last word that fits in 155 characters and ends with an ellipsis.
 *
 * @param string $text Plain text.
 */
function cw_seo_cut( string $text ): string {
	$text = trim( $text );
	if ( mb_strlen( $text ) <= 160 ) {
		return $text;
	}
	$cut = mb_substr( $text, 0, 155 );
	if ( ! preg_match( '/\s/u', mb_substr( $text, 155, 1 ) ) && preg_match( '/^(.*)\s\S*$/su', $cut, $m ) ) {
		$cut = $m[1];
	}
	$cut = (string) preg_replace( '/[\s,;:\-\x{2013}\x{2014}]+$/u', '', $cut );
	return $cut . ( preg_match( '/[.!?]$/', $cut ) ? '' : "\u{2026}" );
}

/**
 * The first text of a page: its paragraphs (else its other text blocks), without placeholder text,
 * shortcodes or blocks that are not text. Long enough to cut a description from.
 *
 * @param WP_Post $post Post.
 */
function cw_seo_content_text( WP_Post $post ): string {
	$content = (string) $post->post_content;
	if ( function_exists( 'excerpt_remove_blocks' ) ) {
		$content = excerpt_remove_blocks( $content );
	}
	$content = strip_shortcodes( $content );
	$parts   = array();
	if ( preg_match_all( '#<p\b[^>]*>(.*?)</p>#is', $content, $m ) ) {
		$parts = $m[1];
	} else {
		$parts = preg_split( '#</(?:h[1-6]|li|blockquote|div|td|figcaption)>|<br\s*/?>|\R{2,}#i', $content );
		$parts = is_array( $parts ) ? $parts : array();
	}
	$text = '';
	foreach ( $parts as $part ) {
		if ( false !== stripos( $part, 'placeholder' ) ) {
			continue; // A dashed placeholder slot or its label, not copy.
		}
		$part = cw_seo_text( $part );
		if ( '' === $part ) {
			continue;
		}
		$text .= ( '' === $text ? '' : ' ' ) . $part;
		if ( mb_strlen( $text ) > 160 ) {
			break;
		}
	}
	return $text;
}

/**
 * Meta description for a page: the manual excerpt, else the workshop summary (`_cw_summary`), else
 * the first 155 characters of its text cut at a word. The front page uses its excerpt or summary,
 * else the captured hero standfirst (the front page template does not print its own content).
 * Pass 0 for a home page that lists the latest posts: that is the standfirst too.
 *
 * A page with no usable text falls back to the site tagline when one is set.
 *
 * Never for password-protected or unpublished content: the result is an empty string, and then no
 * description tag is printed. Never made up.
 *
 * @param int $post_id Post ID, or 0 for the home page.
 */
function cw_meta_description( int $post_id ): string {
	$post = $post_id > 0 ? get_post( $post_id ) : null;
	if ( $post_id > 0 && ! $post instanceof WP_Post ) {
		return '';
	}
	if ( $post && ( '' !== (string) $post->post_password || 'publish' !== $post->post_status ) ) {
		return '';
	}
	$is_front = ! $post || ( 'page' === get_option( 'show_on_front' ) && $post->ID === (int) get_option( 'page_on_front' ) );

	$candidates = array();
	if ( $post ) {
		$candidates[] = $post->post_excerpt;
		$candidates[] = get_post_meta( $post->ID, '_cw_summary', true );
	}
	if ( $is_front && function_exists( 'cw_home_text' ) ) {
		$candidates[] = cw_home_text( 'cw_hero_standfirst' );
	}
	foreach ( $candidates as $candidate ) {
		$text = cw_seo_text( $candidate );
		if ( '' !== $text ) {
			return cw_seo_cut( $text );
		}
	}
	if ( $post && ! $is_front ) {
		$text = cw_seo_cut( cw_seo_content_text( $post ) );
		return '' !== $text ? $text : cw_seo_tagline();
	}
	return '';
}

/**
 * The site tagline (Settings > General), for a page with no text of its own. Empty when none is set;
 * WordPress's stock "Just another WordPress site" is not a tagline.
 */
function cw_seo_tagline(): string {
	$tagline = cw_seo_plain( get_bloginfo( 'description', 'display' ) );
	if ( '' === $tagline || 'Just another WordPress site' === $tagline || __( 'Just another WordPress site' ) === $tagline ) {
		return '';
	}
	return cw_seo_cut( $tagline );
}

/**
 * Whether an SEO plugin marked a post `noindex`. Used to keep such pages out of /llms.txt.
 *
 * @param int $post_id Post ID.
 */
function cw_post_is_noindex( int $post_id ): bool {
	$noindex = '1' === (string) get_post_meta( $post_id, '_yoast_wpseo_meta-robots-noindex', true );
	if ( ! $noindex ) {
		$rank = get_post_meta( $post_id, 'rank_math_robots', true );
		$noindex = is_array( $rank ) && in_array( 'noindex', $rank, true );
	}
	if ( ! $noindex ) {
		$noindex = 'yes' === (string) get_post_meta( $post_id, '_seopress_robots_index', true );
	}
	return (bool) apply_filters( 'cw_post_is_noindex', $noindex, $post_id );
}

/**
 * The home page's description when the request is the home page or the posts page, an archive
 * description for archives, and the page's own description for singular requests. Empty for search
 * and 404.
 */
function cw_seo_request_description(): string {
	if ( is_404() || is_search() ) {
		return '';
	}
	if ( is_singular() ) {
		return cw_meta_description( (int) get_queried_object_id() );
	}
	if ( is_home() ) {
		$posts_page = (int) get_option( 'page_for_posts' );
		return cw_meta_description( 'page' === get_option( 'show_on_front' ) && $posts_page > 0 ? $posts_page : 0 );
	}
	if ( is_archive() ) {
		return cw_seo_cut( cw_seo_text( get_the_archive_description() ) );
	}
	return '';
}

/**
 * Canonical URL of the current request: singular pages through core's wp_get_canonical_url(),
 * the home page, the posts page and archives built from their own links, with the page number for
 * page 2 and up and no query string. Empty on 404 and search.
 */
function cw_canonical_url(): string {
	if ( is_404() || is_search() ) {
		return '';
	}
	if ( is_singular() ) {
		$url = wp_get_canonical_url();
		return is_string( $url ) ? $url : '';
	}
	$base = '';
	if ( is_home() ) {
		$posts_page = (int) get_option( 'page_for_posts' );
		$base       = ( 'page' === get_option( 'show_on_front' ) && $posts_page > 0 ) ? get_permalink( $posts_page ) : home_url( '/' );
	} elseif ( is_category() || is_tag() || is_tax() ) {
		$term = get_queried_object();
		$link = $term instanceof WP_Term ? get_term_link( $term ) : '';
		$base = is_wp_error( $link ) ? '' : $link;
	} elseif ( is_post_type_archive() ) {
		$type = get_query_var( 'post_type' );
		$type = is_array( $type ) ? reset( $type ) : $type;
		$base = is_string( $type ) ? get_post_type_archive_link( $type ) : '';
	} elseif ( is_author() ) {
		$base = get_author_posts_url( (int) get_queried_object_id() );
	} elseif ( is_day() ) {
		$base = get_day_link( (int) get_query_var( 'year' ), (int) get_query_var( 'monthnum' ), (int) get_query_var( 'day' ) );
	} elseif ( is_month() ) {
		$base = get_month_link( (int) get_query_var( 'year' ), (int) get_query_var( 'monthnum' ) );
	} elseif ( is_year() ) {
		$base = get_year_link( (int) get_query_var( 'year' ) );
	}
	if ( ! is_string( $base ) || '' === $base ) {
		return '';
	}
	$paged = (int) get_query_var( 'paged' );
	if ( $paged > 1 ) {
		global $wp_rewrite;
		if ( get_option( 'permalink_structure' ) && false === strpos( $base, '?' ) ) {
			$base = trailingslashit( $base ) . $wp_rewrite->pagination_base . '/' . $paged . '/';
		} else {
			$base = add_query_arg( 'paged', $paged, $base );
		}
	}
	return $base;
}

/**
 * An attachment as [ url, width, height ] when it is an image.
 *
 * @param int    $id   Attachment ID.
 * @param string $size Image size name.
 * @return array{0:string,1:int,2:int}|null
 */
function cw_seo_attachment( int $id, string $size ): ?array {
	if ( $id <= 0 || ! wp_attachment_is_image( $id ) ) {
		return null;
	}
	$src = wp_get_attachment_image_src( $id, $size );
	if ( ! $src || empty( $src[0] ) ) {
		return null;
	}
	return array( (string) $src[0], (int) $src[1], (int) $src[2] );
}

/**
 * The image for link previews: the featured image of a page that is not password-protected, else on
 * the front page the first hero photo, else the custom logo, else the bundled logo. Width and
 * height are 0 when unknown.
 *
 * @return array{0:string,1:int,2:int}
 */
function cw_seo_image(): array {
	$found = null;
	if ( is_singular() ) {
		$post = get_queried_object();
		if ( $post instanceof WP_Post && '' === (string) $post->post_password ) {
			$found = cw_seo_attachment( (int) get_post_thumbnail_id( $post ), 'cw-hero' );
		}
	}
	if ( ! $found && is_front_page() && function_exists( 'cw_hero_images' ) ) {
		$hero = cw_hero_images();
		$found = $hero ? cw_seo_attachment( (int) $hero[0], 'cw-hero' ) : null;
	}
	if ( ! $found ) {
		$found = cw_seo_attachment( (int) get_theme_mod( 'custom_logo' ), 'full' );
	}
	if ( ! $found ) {
		$file  = get_theme_file_path( 'assets/img/logo.webp' );
		$size  = is_readable( $file ) ? wp_getimagesize( $file ) : false;
		$found = array( get_theme_file_uri( 'assets/img/logo.webp' ), $size ? (int) $size[0] : 0, $size ? (int) $size[1] : 0 );
	}
	return $found;
}

/**
 * The page title for Open Graph: the site name on the front page, the page's own title on singular
 * pages, the document title elsewhere.
 */
function cw_seo_og_title(): string {
	$name = cw_seo_plain( get_bloginfo( 'name' ) );
	if ( is_front_page() && '' !== $name ) {
		return $name;
	}
	if ( is_singular() ) {
		$title = cw_seo_plain( get_post_field( 'post_title', (int) get_queried_object_id() ) );
		if ( '' !== $title ) {
			return $title;
		}
	}
	return cw_seo_plain( wp_get_document_title() );
}

/**
 * The locale for og:locale: language and region, such as en_US.
 */
function cw_seo_og_locale(): string {
	return preg_match( '/^([a-z]{2,3})_([A-Z]{2})/', get_locale(), $m ) ? $m[1] . '_' . $m[2] : 'en_US';
}

/**
 * Prints the description, canonical, Open Graph and Twitter tags. Theme-only mode, front end,
 * not on 404 or search (those are noindex). One place, one priority.
 */
function cw_print_seo_head(): void {
	if ( cw_seo_plugin_active() || ! cw_is_front_end() || is_404() || is_search() ) {
		return;
	}
	$tags = array();

	$description = cw_seo_request_description();
	if ( '' !== $description ) {
		$tags[] = '<meta name="description" content="' . esc_attr( $description ) . '" />';
	}
	$canonical = cw_canonical_url();
	if ( '' !== $canonical ) {
		$tags[] = '<link rel="canonical" href="' . esc_url( $canonical ) . '" />';
	}

	$og   = array(
		'og:locale'    => cw_seo_og_locale(),
		'og:type'      => is_singular() ? 'article' : 'website',
		'og:title'     => cw_seo_og_title(),
		'og:site_name' => cw_seo_plain( get_bloginfo( 'name' ) ),
	);
	if ( is_front_page() ) {
		$og['og:type'] = 'website';
	}
	if ( '' !== $description ) {
		$og['og:description'] = $description;
	}
	foreach ( $og as $property => $content ) {
		if ( '' !== $content ) {
			$tags[] = '<meta property="' . esc_attr( $property ) . '" content="' . esc_attr( $content ) . '" />';
		}
	}
	if ( '' !== $canonical ) {
		$tags[] = '<meta property="og:url" content="' . esc_url( $canonical ) . '" />';
	}

	// A password-protected page prints no image at all (its featured image is part of the locked content).
	$queried   = is_singular() ? get_queried_object() : null;
	$protected = $queried instanceof WP_Post && '' !== (string) $queried->post_password;
	$width     = 0;
	if ( ! $protected ) {
		list( $image, $width, $height ) = cw_seo_image();
		$tags[] = '<meta property="og:image" content="' . esc_url( $image ) . '" />';
		if ( $width > 0 && $height > 0 ) {
			$tags[] = '<meta property="og:image:width" content="' . (int) $width . '" />';
			$tags[] = '<meta property="og:image:height" content="' . (int) $height . '" />';
		}
	}
	$tags[] = '<meta name="twitter:card" content="' . ( $width >= 600 ? 'summary_large_image' : 'summary' ) . '" />';

	echo implode( "\n", $tags ) . "\n"; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- each value is escaped above.
}
add_action( 'wp_head', 'cw_print_seo_head', 5 );

/**
 * Core prints its own canonical link on singular pages; the theme prints one for every page type
 * (cw_print_seo_head), so core's is removed in theme-only mode.
 */
function cw_seo_remove_core_canonical(): void {
	if ( ! cw_seo_plugin_active() ) {
		remove_action( 'wp_head', 'rel_canonical' );
	}
}
add_action( 'wp', 'cw_seo_remove_core_canonical' );

/**
 * Robots meta (core's wp_robots API): noindex on 404 and search results, paged ones included.
 * Core already adds max-image-preview:large on public sites and noindex on search; this adds the 404.
 *
 * @param array<string,string|bool> $robots Directives.
 * @return array<string,string|bool>
 */
function cw_seo_robots( array $robots ): array {
	if ( cw_seo_plugin_active() || ! ( is_404() || is_search() ) ) {
		return $robots;
	}
	if ( function_exists( 'wp_robots_no_robots' ) ) {
		return wp_robots_no_robots( $robots );
	}
	$robots['noindex'] = true;
	return $robots;
}
add_filter( 'wp_robots', 'cw_seo_robots' );

/**
 * Title separator: an en dash (theme-only mode).
 *
 * @param string $sep Separator.
 */
function cw_seo_title_separator( $sep ): string {
	return cw_seo_plugin_active() ? (string) $sep : "\u{2013}";
}
add_filter( 'document_title_separator', 'cw_seo_title_separator' );

/**
 * Title parts (theme-only mode): "Page title – Site name"; on the front page "Site name – tagline"
 * when a tagline is set. WordPress's stock tagline is not a tagline.
 *
 * @param array<string,string> $parts Title parts.
 * @return array<string,string>
 */
function cw_seo_title_parts( $parts ): array {
	$parts = (array) $parts;
	if ( cw_seo_plugin_active() ) {
		return $parts;
	}
	if ( isset( $parts['tagline'] ) ) {
		$tagline = trim( (string) $parts['tagline'] );
		// phpcs:ignore WordPress.WP.I18n.MissingArgDomain -- core's own string.
		if ( '' === $tagline || 'Just another WordPress site' === $tagline || __( 'Just another WordPress site' ) === $tagline ) {
			unset( $parts['tagline'] );
		}
	}
	return $parts;
}
add_filter( 'document_title_parts', 'cw_seo_title_parts' );
