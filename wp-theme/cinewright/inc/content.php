<?php
/**
 * Content behaviour shared by the remaining templates: heading safety, the newsletter
 * shortcode, plugin-form wrapper and the search form id.
 *
 * @package cinewright
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

add_filter( 'render_block', 'cw_demote_h1_blocks', 10, 2 );

/**
 * Front end only: a level 1 Heading block would be a second h1 on the page (the page head owns the
 * only one), so it prints as an h2. Other levels are left alone.
 *
 * @param string $html  Block HTML.
 * @param array  $block Parsed block.
 */
function cw_demote_h1_blocks( $html, $block ) {
	if ( ! is_string( $html ) || ! is_array( $block ) || 'core/heading' !== ( $block['blockName'] ?? '' ) || 1 !== (int) ( $block['attrs']['level'] ?? 2 ) || ! cw_is_front_end() ) {
		return $html;
	}
	$html = (string) preg_replace( '#^(\s*)<h1\b#i', '$1<h2', $html, 1 );
	return (string) preg_replace( '#</h1>(\s*)$#i', '</h2>$1', $html, 1 );
}

add_action( 'init', 'cw_register_newsletter_shortcode', 99 );

/**
 * The captured Newsletter page prints a literal [newsletter] shortcode with no plugin behind it. No
 * sign-up provider is chosen, so this registers the shortcode only when no plugin has: visitors see
 * nothing, people who can edit pages see a notice saying what is missing.
 */
function cw_register_newsletter_shortcode(): void {
	if ( ! shortcode_exists( 'newsletter' ) ) {
		add_shortcode( 'newsletter', 'cw_newsletter_shortcode' );
	}
}

/**
 * Output of the fallback [newsletter] shortcode.
 */
function cw_newsletter_shortcode(): string {
	if ( ! current_user_can( 'edit_pages' ) ) {
		return '';
	}
	return '<div class="notice" role="note"><p>' . esc_html__( 'Newsletter sign-up is not set up yet. Choose a provider, then replace this shortcode.', 'cinewright' ) . '</p></div>';
}

add_filter( 'do_shortcode_tag', 'cw_wrap_plugin_form', 10, 2 );

/**
 * Wraps the output of a Forminator shortcode in `.plugin-form`, which the theme styles. The plugin's own
 * assets are not touched.
 *
 * @param string $output Shortcode output.
 * @param string $tag    Shortcode name.
 */
function cw_wrap_plugin_form( $output, $tag ) {
	if ( is_string( $output ) && '' !== trim( $output ) && is_string( $tag ) && 0 === strpos( $tag, 'forminator' ) ) {
		return '<div class="plugin-form">' . $output . '</div>';
	}
	return $output;
}

/**
 * Whether the current singular content needs forms.css: a form, a Forminator shortcode, the password form,
 * or the editor notice of the newsletter shortcode.
 */
function cw_request_has_form(): bool {
	$post = is_singular() ? get_post() : null;
	if ( ! $post ) {
		return false;
	}
	if ( post_password_required( $post ) ) {
		return true;
	}
	$content = (string) $post->post_content;
	if ( preg_match( '#<form\b|\[forminator|plugin-form#i', $content ) ) {
		return true;
	}
	return has_shortcode( $content, 'newsletter' ) && current_user_can( 'edit_pages' );
}
