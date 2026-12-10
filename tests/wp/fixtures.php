<?php
/**
 * Test fixtures, loaded as a must-use plugin by the Playground scripts.
 * Creates any missing fixture page; safe to run on every request.
 */
add_action( 'init', function () {
	$slugs = array(
		// The front page carries a block so the "no block library on the front page" rule is tested.
		'home'                      => array( 'Home', array( 'post_content' => "<!-- wp:paragraph -->\n<p>Home content.</p>\n<!-- /wp:paragraph -->" ) ),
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
	$ids     = array();
	$created = false;
	foreach ( $slugs as $slug => $title ) {
		$args = array();
		if ( is_array( $title ) ) {
			list( $title, $args ) = $title;
		}
		// Each fixture is created on its own, so a persisted site that lacks one gets only that one.
		$existing = get_page_by_path( $slug );
		if ( $existing ) {
			$id = $existing->ID;
		} else {
			$created = true;
			$id = wp_insert_post( array_merge( array(
				'post_type'    => 'page',
				'post_status'  => 'publish',
				'post_name'    => $slug,
				'post_title'   => $title,
				'post_content' => '',
			), $args ), true );
		}
		if ( is_wp_error( $id ) || ! $id ) {
			continue; // Try again on the next request.
		}
		$ids[ $slug ] = $id;
	}
	if ( isset( $ids['home'] ) && (int) get_option( 'page_on_front' ) !== $ids['home'] ) {
		update_option( 'show_on_front', 'page' );
		update_option( 'page_on_front', $ids['home'] );
	}
	if ( $created ) {
		flush_rewrite_rules( false );
	}
} );

// Test hook: ?cw_test_cta=unsafe feeds a hostile call-to-action URL through the theme mods.
add_filter( 'theme_mod_cw_cta_url', function ( $value ) {
	return ( isset( $_GET['cw_test_cta'] ) && 'unsafe' === $_GET['cw_test_cta'] ) ? 'javascript:alert(1)' : $value;
} );
add_filter( 'theme_mod_cw_cta2_url', function ( $value ) {
	return ( isset( $_GET['cw_test_cta'] ) && 'unsafe' === $_GET['cw_test_cta'] ) ? 'data:text/html;base64,AAAA' : $value;
} );

// Test hook: ?cw_test_social=empty simulates both social links saved as empty.
foreach ( array( 'cw_org_instagram', 'cw_org_facebook' ) as $cw_key ) {
	add_filter( 'theme_mod_' . $cw_key, function ( $value ) {
		return ( isset( $_GET['cw_test_social'] ) && 'empty' === $_GET['cw_test_social'] ) ? '' : $value;
	} );
}

// Test hook: ?cw_test_script=jquery enqueues a script that depends on jQuery.
add_action( 'wp_enqueue_scripts', function () {
	if ( isset( $_GET['cw_test_script'] ) && 'jquery' === $_GET['cw_test_script'] ) {
		wp_enqueue_script( 'cw-test-dep', home_url( '/cw-test-dep.js' ), array( 'jquery' ), null, true );
	}
} );

// Test endpoint: /?cw_test_sanitize=phone|url&v=<value> prints the sanitizer result.
add_action( 'init', function () {
	if ( ! isset( $_GET['cw_test_sanitize'], $_GET['v'] ) ) {
		return;
	}
	$v = wp_unslash( $_GET['v'] );
	header( 'Content-Type: text/plain' );
	echo 'phone' === $_GET['cw_test_sanitize'] ? cw_sanitize_phone( $v ) : cw_sanitize_cta_url( $v ); // phpcs:ignore
	exit;
} );
