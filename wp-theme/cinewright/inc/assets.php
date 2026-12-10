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
 * Reads a stylesheet from assets/css, without comments, indentation or spaces around punctuation.
 *
 * @param string $name File name without the extension.
 */
function cw_read_css( string $name ): string {
	$file = get_template_directory() . '/assets/css/' . $name . '.css';
	if ( ! is_readable( $file ) ) {
		return '';
	}
	$css = (string) file_get_contents( $file ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents
	$css = preg_replace( '#/\*.*?\*/#s', '', $css );
	$css = preg_replace( '/^[ \t]+|[ \t]+$/m', '', $css );
	// Compact whitespace around braces, semicolons, commas and colons. Spaces inside values
	// (calc(), rgb(), media ranges) stay; none of the theme's CSS has braces inside strings.
	$css = preg_replace( '/\s*\n\s*/', ' ', $css );
	$css = preg_replace( '/\s*([{};,])\s*/', '$1', $css );
	$css = preg_replace( '/:\s+/', ':', $css );
	$css = str_replace( ';}', '}', $css );
	return trim( $css );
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
	cw_inline_css( cw_page_css() );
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
