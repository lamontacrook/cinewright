<?php
/**
 * Theme supports, menus, image sizes and the navigation fallback.
 *
 * @package cinewright
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

add_action( 'after_setup_theme', 'cw_setup' );

/**
 * Registers theme supports, menu locations and image sizes.
 */
function cw_setup(): void {
	add_theme_support( 'title-tag' );
	add_theme_support( 'post-thumbnails' );
	add_theme_support( 'html5', array( 'search-form', 'comment-form', 'comment-list', 'gallery', 'caption', 'style', 'script' ) );
	add_theme_support(
		'custom-logo',
		array(
			'height'      => 104,
			'width'       => 206,
			'flex-height' => true,
			'flex-width'  => true,
		)
	);

	// Tokens and content styles first so the editor canvas matches the front end; editor.css sets the canvas itself.
	add_theme_support( 'editor-styles' );
	add_editor_style( array( 'assets/css/tokens.css', 'assets/css/content.css', 'assets/css/editor.css' ) );

	register_nav_menus(
		array(
			'primary' => __( 'Primary navigation', 'cinewright' ),
			'footer'  => __( 'Footer navigation', 'cinewright' ),
		)
	);

	add_image_size( 'cw-hero', 1920, 9999 );
	add_image_size( 'cw-card', 800, 9999 );
	add_image_size( 'cw-thumb', 400, 9999 );
}

/**
 * Captured navigation (stardust/current/pages/index.json), used when no menu is
 * assigned to the primary location. Paths are joined to the site URL.
 *
 * @return array<int, array{label: string, url: string}>
 */
function cw_nav_fallback(): array {
	$items = array(
		array( 'Home', '/workshop/' ),
		array( 'Calendar', '/calendar/' ),
		array( 'Inquiries', '/contact/' ),
		array( 'Productions', '/production-splash-page/' ),
	);
	$out   = array();
	foreach ( $items as $item ) {
		$out[] = array(
			'label' => $item[0],
			'url'   => home_url( $item[1] ),
		);
	}
	return $out;
}

/**
 * Prints the primary navigation list: the assigned menu, or the captured fallback.
 */
function cw_primary_nav(): void {
	if ( has_nav_menu( 'primary' ) ) {
		wp_nav_menu(
			array(
				'theme_location' => 'primary',
				'container'      => false,
				'depth'          => 1,
				'items_wrap'     => '<ul class="nav-list">%3$s</ul>',
			)
		);
		return;
	}
	global $wp;
	$current = trailingslashit( home_url( '/' . ltrim( $wp->request ?? '', '/' ) ) );
	echo '<ul class="nav-list">';
	foreach ( cw_nav_fallback() as $item ) {
		$is_current = trailingslashit( $item['url'] ) === $current;
		printf(
			'<li><a href="%1$s"%3$s>%2$s</a></li>',
			esc_url( $item['url'] ),
			esc_html( $item['label'] ),
			$is_current ? ' aria-current="page"' : ''
		);
	}
	echo '</ul>';
}
