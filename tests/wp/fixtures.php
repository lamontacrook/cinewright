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
	$ids = array();
	foreach ( $slugs as $slug => $title ) {
		$existing = get_page_by_path( $slug );
		if ( $existing ) {
			$id = $existing->ID;
		} else {
			$id = wp_insert_post( array(
				'post_type'    => 'page',
				'post_status'  => 'publish',
				'post_name'    => $slug,
				'post_title'   => $title,
				'post_content' => '',
			), true );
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
