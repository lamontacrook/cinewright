<?php
/**
 * Test fixtures, loaded as a must-use plugin by the Playground scripts.
 * Creates the fixture pages; safe to run on every request.
 */
add_action( 'init', function () {
	if ( get_option( 'cw_fixtures_done' ) ) {
		return;
	}
	$slugs = array(
		'home'                      => 'Home',
		'dancing-in-the-streets'    => 'Dancing in the streets',
		'documentary-launching-pad' => 'Documentary launching pad',
		'india-up-close'            => 'India up close',
		'newsletter'                => 'Newsletter',
		'contact'                   => 'Contact',
	);
	// Extra fixtures: slug => [ title, extra wp_insert_post args ].
	$extra = array(
		// 120 characters, words of at most 20 characters.
		'long-title'      => array( 'Documentary travel workshops teach you to shoot edit and tell stories about real people in places that stay with you now', array() ),
		// 120 characters with no break opportunity at all.
		'long-unbroken'   => array( str_repeat( 'Cinewright', 12 ), array() ),
		'private-videos'  => array( 'Videos', array( 'post_password' => 'cw-test-password' ) ),
		'block-page'      => array( 'Block page', array( 'post_content' => "<!-- wp:paragraph -->\n<p>Block content.</p>\n<!-- /wp:paragraph -->" ) ),
	);
	foreach ( $extra as $slug => $def ) {
		$slugs[ $slug ] = $def;
	}
	$ids = array();
	foreach ( $slugs as $slug => $title ) {
		$args = array();
		if ( is_array( $title ) ) {
			list( $title, $args ) = $title;
		}
		$existing = get_page_by_path( $slug );
		if ( $existing ) {
			$id = $existing->ID;
		} else {
			$id = wp_insert_post( array_merge( array(
				'post_type'    => 'page',
				'post_status'  => 'publish',
				'post_name'    => $slug,
				'post_title'   => $title,
				'post_content' => '',
			), $args ), true );
		}
		if ( is_wp_error( $id ) || ! $id ) {
			return; // Try again on the next request; do not set the done flag.
		}
		$ids[ $slug ] = $id;
	}
	update_option( 'show_on_front', 'page' );
	update_option( 'page_on_front', $ids['home'] );
	flush_rewrite_rules( false );
	update_option( 'cw_fixtures_done', 1 );
} );

// Test hook: ?cw_test_cta=unsafe feeds a hostile call-to-action URL through the theme mods.
add_filter( 'theme_mod_cw_cta_url', function ( $value ) {
	return ( isset( $_GET['cw_test_cta'] ) && 'unsafe' === $_GET['cw_test_cta'] ) ? 'javascript:alert(1)' : $value;
} );
add_filter( 'theme_mod_cw_cta2_url', function ( $value ) {
	return ( isset( $_GET['cw_test_cta'] ) && 'unsafe' === $_GET['cw_test_cta'] ) ? 'data:text/html;base64,AAAA' : $value;
} );
