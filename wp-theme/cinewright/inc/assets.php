<?php
/**
 * Asset loading: inline CSS, one font preload, and removal of WordPress defaults
 * the theme does not use. Yoast SEO output in wp_head (title, canonical, robots,
 * JSON-LD) is left alone.
 *
 * @package cinewright
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Page CSS registered by templates. Pass names to add, or nothing to read.
 *
 * @param string ...$names File names in assets/css without the extension.
 * @return string[]
 */
function cw_page_css( string ...$names ): array {
	static $registered = array();
	foreach ( $names as $name ) {
		if ( preg_match( '/^[a-z0-9-]+$/', $name ) && ! in_array( $name, $registered, true ) ) {
			$registered[] = $name;
		}
	}
	return $registered;
}

/**
 * Minifies CSS: drops comments and whitespace around punctuation. Quoted strings, url(...)
 * and an empty-value custom property (`--x: ;`) are copied unchanged, so `content: ", "`,
 * `[title="a: b"]` and data URIs keep their meaning.
 *
 * @param string $css Source CSS.
 */
function cw_minify_css( string $css ): string {
	$string = '"(?:\\\\.|[^"\\\\])*"|\'(?:\\\\.|[^\'\\\\])*\'';
	$parts  = preg_split(
		'#(/\*.*?\*/|url\(\s*(?:' . $string . '|[^)]*)\s*\)|' . $string . '|--[\w-]+:\s+;)#s',
		$css,
		-1,
		PREG_SPLIT_DELIM_CAPTURE
	);
	$out    = '';
	foreach ( $parts as $i => $part ) {
		if ( 0 === $i % 2 ) {
			$part = preg_replace( '/\s+/', ' ', $part );
			$part = preg_replace( '/\s*([{};,])\s*/', '$1', $part );
			$part = preg_replace( '/:\s+(?![;}])/', ':', $part );
			$out .= str_replace( ';}', '}', $part );
		} elseif ( '/*' !== substr( $part, 0, 2 ) ) {
			$out .= $part;
		}
	}
	return trim( str_replace( ';}', '}', $out ) );
}

/**
 * Reads a stylesheet from assets/css, minified. The result is kept in a transient keyed on the
 * theme version and the file's modification time, so the work is not repeated on every request.
 *
 * @param string $name File name without the extension.
 */
function cw_read_css( string $name ): string {
	$file = get_template_directory() . '/assets/css/' . $name . '.css';
	if ( ! is_readable( $file ) ) {
		return '';
	}
	$key = 'cw_css_' . md5( $name . '|' . wp_get_theme()->get( 'Version' ) . '|' . filemtime( $file ) );
	$css = get_transient( $key );
	if ( ! is_string( $css ) ) {
		$css = cw_minify_css( (string) file_get_contents( $file ) ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents
		set_transient( $key, $css, 30 * DAY_IN_SECONDS );
	}
	return $css;
}

/**
 * The page CSS files this request needs, decided from what the request shows. Every
 * template gets its CSS without registering anything; a template may still add names with
 * cw_page_css(). Later tasks extend the map through the `cw_css_for_request` filter or by
 * adding a branch here.
 *
 * Always loaded: tokens, base, shell, components. Files:
 *  - content:  singular pages, 404
 *  - workshop: facts, placeholders, past label, workshop cards: workshop and calendar templates (the front page adds its own through cw_home_css())
 *  - video:    video facade: workshop template, or content that mentions a YouTube or Vimeo video
 *  - cards:    link cards, post cards, pagination, empty state: blog, archives, search
 *  - post:     previous and next post links: single posts
 *  - forms:    plugin forms, search form, password form, editor notice: search, and singular content with a form, a Forminator shortcode, a password form or the [newsletter] notice
 *
 * @return string[]
 */
function cw_css_for_request(): array {
	$files = array();
	if ( is_404() ) {
		$files[] = 'content';
	} elseif ( is_home() || ( ! is_singular() && ( is_archive() || is_search() ) ) ) {
		$files[] = 'cards';
		if ( is_search() ) {
			$files[] = 'forms';
		}
	} elseif ( is_singular() ) {
		$files[] = 'content';
		$post    = get_post();
		if ( $post && post_password_required( $post ) ) {
			// A locked page shows the title, the password form and the closing band only.
			$files[] = 'forms';
		} else {
			if ( is_page_template( 'templates/workshop.php' ) || ( $post && cw_is_workshop( $post->ID ) ) ) {
				array_push( $files, 'workshop', 'video' );
			}
			if ( is_page_template( 'templates/calendar.php' ) ) {
				$files[] = 'workshop';
			}
			if ( $post && preg_match( '#video-facade|vimeo-facade|youtube\.com|youtu\.be|vimeo\.com#i', (string) $post->post_content ) ) {
				$files[] = 'video';
			}
			if ( is_singular( 'post' ) ) {
				$files[] = 'post';
			}
			if ( cw_request_has_form() ) {
				$files[] = 'forms';
			}
		}
	}
	$files = apply_filters( 'cw_css_for_request', $files );
	return array_values( array_unique( array_filter( array_map( 'strval', (array) $files ) ) ) );
}

/**
 * Names of the page CSS files printed in <head> on this request. Pass a list to record it.
 *
 * @param string[]|null $set Files just printed, or null to read.
 * @return string[]
 */
function cw_css_printed( ?array $set = null ): array {
	static $printed = null;
	if ( null !== $set ) {
		$printed = $set;
	}
	return (array) $printed;
}

/**
 * Debug guard for a part that needs a stylesheet: when WP_DEBUG is on and the head has
 * already printed without the file, report it (tests fail on the notice).
 *
 * @param string $name  File name without the extension.
 * @param string $where The function or template part that needs it.
 */
function cw_require_css( string $name, string $where ): void {
	if ( ! ( defined( 'WP_DEBUG' ) && WP_DEBUG ) || ! did_action( 'wp_head' ) || in_array( $name, cw_css_printed(), true ) ) {
		return;
	}
	_doing_it_wrong(
		esc_html( $where ),
		esc_html( sprintf( 'assets/css/%1$s.css is not loaded on this request. Add it to cw_css_for_request() or call cw_page_css( \'%1$s\' ) before get_header().', $name ) ),
		'1.0'
	);
}

/**
 * Prints one <style id="cw-css"> with tokens, base, shell and components CSS plus the given files.
 * Font URLs are rewritten from ../fonts/ to absolute theme URLs. The result is built
 * once per set of files per request.
 *
 * @param string[] $files Extra file names in assets/css without the extension.
 */
function cw_inline_css( array $files = array() ): void {
	static $cache = array();
	$names = array_values( array_unique( array_merge( array( 'tokens', 'base', 'shell', 'components' ), $files ) ) );
	$key   = implode( ',', $names );
	if ( ! isset( $cache[ $key ] ) ) {
		$css = '';
		foreach ( $names as $name ) {
			if ( preg_match( '/^[a-z0-9-]+$/', $name ) ) {
				$css .= cw_read_css( $name ) . "\n";
			}
		}
		$css = str_replace( '../fonts/', get_template_directory_uri() . '/assets/fonts/', $css );
		// Nothing in the CSS may close the element early.
		$cache[ $key ] = str_ireplace( '</style', '<\\/style', $css );
	}
	echo '<style id="cw-css">' . "\n" . $cache[ $key ] . '</style>' . "\n"; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
}

add_action( 'wp_head', 'cw_head_assets', 1 );

/**
 * Prints the font preload and the inline CSS first in <head>.
 */
function cw_head_assets(): void {
	printf(
		'<link rel="preload" as="font" type="font/woff2" href="%s" crossorigin>' . "\n",
		esc_url( get_template_directory_uri() . '/assets/fonts/montserrat-800.woff2' )
	);
	$files = array_values( array_unique( array_merge( cw_css_for_request(), cw_page_css() ) ) );
	cw_css_printed( $files );
	cw_inline_css( $files );
}

add_action( 'wp', 'cw_trim_block_assets' );

/**
 * Front end only: unless the page's content has blocks, stop WordPress from adding
 * global styles, duotone SVG filters and classic-theme styles.
 */
function cw_trim_block_assets(): void {
	if ( is_admin() || is_customize_preview() || cw_needs_block_styles() ) {
		return;
	}
	remove_action( 'wp_enqueue_scripts', 'wp_enqueue_global_styles' );
	remove_action( 'wp_footer', 'wp_enqueue_global_styles', 1 );
	remove_action( 'wp_body_open', 'wp_global_styles_render_svg_filters' );
	remove_action( 'wp_enqueue_scripts', 'wp_enqueue_classic_theme_styles' );
}

add_action( 'wp_enqueue_scripts', 'cw_dequeue_defaults', 100 );

/**
 * Dequeues front-end assets the theme does not use. Nothing is deregistered: jQuery
 * stays registered, so a plugin script that depends on it (a form plugin, the Customizer
 * preview) still works and jQuery prints only then. Block styles stay on singular pages
 * (never the front page) whose content has blocks.
 */
function cw_dequeue_defaults(): void {
	if ( is_admin() || is_customize_preview() ) {
		return;
	}
	wp_dequeue_script( 'wp-embed' );
	if ( cw_needs_block_styles() ) {
		return;
	}
	foreach ( array( 'global-styles', 'classic-theme-styles', 'wp-block-library', 'wp-block-library-theme', 'wc-blocks-style' ) as $handle ) {
		wp_dequeue_style( $handle );
	}
}

/**
 * Whether the current request shows content that uses blocks.
 */
function cw_needs_block_styles(): bool {
	if ( ! is_singular() || is_front_page() ) {
		return false;
	}
	$post = get_post();
	return $post && has_blocks( $post );
}

add_action( 'wp_enqueue_scripts', 'cw_enqueue_motion' );

/**
 * The theme's only script: reveal on scroll, stat count-up and the video facade. Footer, deferred,
 * front end only, no dependencies (so no jQuery). Versioned by the file's modification time.
 * A future Content-Security-Policy needs `frame-src player.vimeo.com www.youtube-nocookie.com`
 * (the player appears only after a click) and `script-src 'self'` (the theme prints no other script).
 */
function cw_enqueue_motion(): void {
	if ( is_admin() || is_customize_preview() ) {
		return;
	}
	$file = get_template_directory() . '/assets/js/motion.js';
	if ( ! is_readable( $file ) ) {
		return;
	}
	wp_enqueue_script(
		'cw-motion',
		get_theme_file_uri( 'assets/js/motion.js' ),
		array(),
		(string) filemtime( $file ),
		array(
			'strategy'  => 'defer',
			'in_footer' => true,
		)
	);
}

add_filter( 'wp_resource_hints', 'cw_own_host_hints', 10, 2 );

/**
 * Core adds a dns-prefetch (or preconnect) for a script host that differs from $_SERVER['HTTP_HOST']. That string
 * includes a port, so the theme's own script would hint its own host on a non-default port.
 * Drops hints for the site's own host (host only, port ignored).
 *
 * @param array  $urls          URLs to print.
 * @param string $relation_type Relation type.
 * @return array
 */
function cw_own_host_hints( $urls, $relation_type ) {
	if ( ! in_array( $relation_type, array( 'dns-prefetch', 'preconnect' ), true ) ) {
		return $urls;
	}
	$own = wp_parse_url( home_url(), PHP_URL_HOST );
	return array_values(
		array_filter(
			(array) $urls,
			static function ( $url ) use ( $own ) {
				$url  = is_array( $url ) ? (string) ( $url['href'] ?? '' ) : (string) $url; // Core passes bare hosts for dns-prefetch.
				$host = wp_parse_url( false === strpos( $url, '//' ) ? '//' . $url : $url, PHP_URL_HOST );
				return $host !== $own;
			}
		)
	);
}

add_action( 'wp_head', 'cw_favicon', 2 );

/**
 * The captured Cinewright favicon (stardust/current/assets/favicon.jpg, 32 px) when no Site Icon is set,
 * so browsers do not request /favicon.ico and get a 404 (a Lighthouse best-practices console error).
 * A Site Icon from Appearance > Customize replaces it: core prints that one.
 */
function cw_favicon(): void {
	if ( has_site_icon() || is_customize_preview() ) {
		return;
	}
	printf( '<link rel="icon" href="%s" type="image/png" sizes="32x32">' . "\n", esc_url( get_theme_file_uri( 'assets/img/favicon.png' ) ) );
}

add_action( 'init', 'cw_clean_head' );

/**
 * Front end only: removes emoji, oEmbed discovery, generator, RSD and shortlink output.
 * Feeds (generator) and email (emoji conversion) are left alone.
 */
function cw_clean_head(): void {
	if ( is_admin() ) {
		return;
	}
	remove_action( 'wp_head', 'print_emoji_detection_script', 7 );
	remove_action( 'wp_print_styles', 'print_emoji_styles' );
	remove_action( 'wp_enqueue_scripts', 'wp_enqueue_emoji_styles' );
	add_filter( 'emoji_svg_url', '__return_false' );

	remove_action( 'wp_head', 'wp_oembed_add_discovery_links' );
	remove_action( 'wp_head', 'wp_oembed_add_host_js' );

	remove_action( 'wp_head', 'wp_generator' );
	remove_action( 'wp_head', 'rsd_link' );
	remove_action( 'wp_head', 'wp_shortlink_wp_head' );
	remove_action( 'template_redirect', 'wp_shortlink_header', 11 );
}
