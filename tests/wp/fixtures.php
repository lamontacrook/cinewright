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
		// Workshops. Fake values, far-future dates so they never expire (ws-expired is past on purpose).
		'ws-late'         => array( 'Workshop late', cw_test_workshop( array( '_cw_start_date' => '2099-09-28', '_cw_end_date' => '2099-10-05', '_cw_place' => 'Test place B', '_cw_price' => '6280', '_cw_currency' => 'USD', '_cw_capacity' => '8', '_cw_summary' => 'Late summary.' ) ) ),
		'ws-early'        => array( 'Workshop early', cw_test_workshop( array( '_cw_start_date' => '2099-05-10', '_cw_end_date' => '2099-05-17', '_cw_place' => 'Test place A', '_cw_price' => '4200', '_cw_currency' => 'EUR', '_cw_capacity' => '6', '_cw_summary' => 'Early summary.' ) ) ),
		'ws-undated'      => array( 'Workshop undated', cw_test_workshop( array() ) ),
		'ws-past'         => array( 'Workshop past', cw_test_workshop( array( '_cw_status' => 'past', '_cw_start_date' => '2098-01-05', '_cw_end_date' => '2098-01-12', '_cw_place' => 'Test place C', '_cw_price' => '3000', '_cw_capacity' => '4' ) ) ),
		// Status says upcoming, but the end date was long ago: past by derivation.
		'ws-expired'      => array( 'Workshop expired', cw_test_workshop( array( '_cw_status' => 'upcoming', '_cw_start_date' => '2020-01-03', '_cw_end_date' => '2020-01-10', '_cw_place' => 'Test place D' ) ) ),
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

/**
 * Builds wp_insert_post args for a workshop fixture: the template plus meta.
 */
function cw_test_workshop( array $meta ): array {
	return array( 'meta_input' => array_merge( array( '_wp_page_template' => 'templates/workshop.php' ), $meta ) );
}

// Test endpoints, on the front page: render, query and write through the theme's workshop helpers.
add_action( 'template_redirect', function () {
	if ( ! is_front_page() ) {
		return;
	}
	$page = function ( $slug ) {
		$p = isset( $_GET['slug'] ) ? get_page_by_path( sanitize_key( wp_unslash( $_GET['slug'] ) ) ) : null;
		return $p ? $p->ID : 0;
	};
	// /?cw_test_workshops=upcoming|past|any prints a JSON list of slugs.
	if ( isset( $_GET['cw_test_workshops'] ) ) {
		header( 'Content-Type: application/json' );
		echo wp_json_encode( array_map( function ( $p ) { return $p->post_name; }, cw_get_workshops( sanitize_key( wp_unslash( $_GET['cw_test_workshops'] ) ) ) ) );
		exit;
	}
	// /?cw_test_past=1&slug=x prints 1 or 0.
	if ( isset( $_GET['cw_test_past'] ) ) {
		header( 'Content-Type: text/plain' );
		echo cw_workshop_is_past( $page( 0 ) ) ? '1' : '0';
		exit;
	}
	// /?cw_test_part=facts|card|facts-compact&slug=x renders a template part inside the theme shell.
	if ( isset( $_GET['cw_test_part'] ) ) {
		$part = sanitize_key( wp_unslash( $_GET['cw_test_part'] ) );
		get_header();
		echo '<main id="main"><div class="wrap">';
		if ( 'card' === $part ) {
			get_template_part( 'template-parts/workshop-card', null, array( 'post_id' => $page( 0 ) ) );
		} else {
			get_template_part( 'template-parts/facts', null, array( 'post_id' => $page( 0 ), 'compact' => 'facts-compact' === $part ) );
		}
		echo '</div></main>';
		get_footer();
		exit;
	}
	// /?cw_test_meta=_cw_price&slug=x&v=... saves through update_post_meta and prints the stored value.
	if ( isset( $_GET['cw_test_meta'], $_GET['v'] ) ) {
		header( 'Content-Type: text/plain' );
		$key = sanitize_text_field( wp_unslash( $_GET['cw_test_meta'] ) );
		update_post_meta( $page( 0 ), $key, wp_unslash( $_GET['v'] ) );
		echo '[' . get_post_meta( $page( 0 ), $key, true ) . ']'; // phpcs:ignore
		exit;
	}
} );
