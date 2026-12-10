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
 * Reads a stylesheet from assets/css, without comments or indentation.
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
	$css = preg_replace( "/\n{2,}/", "\n", $css );
	return trim( $css );
}

/**
 * Prints one <style id="cw-css"> with tokens, base and shell CSS plus the given files.
 * Font URLs are rewritten from ../fonts/ to absolute theme URLs.
 *
 * @param string[] $files Extra file names in assets/css without the extension.
 */
function cw_inline_css( array $files = array() ): void {
	$names = array_values( array_unique( array_merge( array( 'tokens', 'base', 'shell' ), $files ) ) );
	$css   = '';
	foreach ( $names as $name ) {
		if ( preg_match( '/^[a-z0-9-]+$/', $name ) ) {
			$css .= cw_read_css( $name ) . "\n";
		}
	}
	$css = str_replace( '../fonts/', get_template_directory_uri() . '/assets/fonts/', $css );
	// The CSS comes from theme files, not from users; "</style" cannot appear in it.
	echo '<style id="cw-css">' . "\n" . $css . '</style>' . "\n"; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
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

add_action( 'wp_enqueue_scripts', 'cw_dequeue_defaults', 100 );

/**
 * Removes scripts and styles the theme does not use. wp-block-library stays only on
 * singular pages (never the front page) whose content has blocks.
 */
function cw_dequeue_defaults(): void {
	$handles = array( 'jquery', 'jquery-core', 'jquery-migrate', 'wp-embed', 'global-styles', 'classic-theme-styles' );
	if ( ! cw_needs_block_styles() ) {
		$handles = array_merge( $handles, array( 'wp-block-library', 'wp-block-library-theme', 'wc-blocks-style' ) );
	}
	foreach ( $handles as $handle ) {
		wp_dequeue_style( $handle );
		wp_deregister_style( $handle );
		wp_dequeue_script( $handle );
		wp_deregister_script( $handle );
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
 * Removes emoji, oEmbed discovery, generator, RSD, shortlink and global-styles output.
 */
function cw_clean_head(): void {
	// Emoji.
	remove_action( 'wp_head', 'print_emoji_detection_script', 7 );
	remove_action( 'wp_print_styles', 'print_emoji_styles' );
	remove_action( 'wp_enqueue_scripts', 'wp_enqueue_emoji_styles' );
	remove_action( 'admin_print_scripts', 'print_emoji_detection_script' );
	remove_action( 'admin_print_styles', 'print_emoji_styles' );
	remove_filter( 'the_content_feed', 'wp_staticize_emoji' );
	remove_filter( 'comment_text_rss', 'wp_staticize_emoji' );
	remove_filter( 'wp_mail', 'wp_staticize_emoji_for_email' );
	add_filter( 'emoji_svg_url', '__return_false' );

	// oEmbed discovery and the embed host script.
	remove_action( 'wp_head', 'wp_oembed_add_discovery_links' );
	remove_action( 'wp_head', 'wp_oembed_add_host_js' );

	// Generator, RSD and shortlink.
	remove_action( 'wp_head', 'wp_generator' );
	add_filter( 'the_generator', '__return_empty_string' );
	remove_action( 'wp_head', 'rsd_link' );
	remove_action( 'wp_head', 'wp_shortlink_wp_head' );
	remove_action( 'template_redirect', 'wp_shortlink_header', 11 );

	// Global styles, SVG duotone filters and classic theme styles (block-theme output).
	remove_action( 'wp_enqueue_scripts', 'wp_enqueue_global_styles' );
	remove_action( 'wp_footer', 'wp_enqueue_global_styles', 1 );
	remove_action( 'wp_body_open', 'wp_global_styles_render_svg_filters' );
	remove_action( 'wp_enqueue_scripts', 'wp_enqueue_classic_theme_styles' );
}
