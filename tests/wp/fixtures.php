<?php
/**
 * Test fixtures, loaded as a must-use plugin by the Playground scripts.
 * Creates any missing fixture page; safe to run on every request.
 */
add_action( 'init', function () {
	// While the real-content set is on (Task 15) the fixture pages that share a slug are parked; do not recreate them.
	if ( 'on' === get_option( 'cw_test_real', 'off' ) ) {
		return;
	}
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
		'ws-past'         => array( 'Workshop past', cw_test_workshop( array( '_cw_status' => 'past', '_cw_start_date' => '2098-01-05', '_cw_end_date' => '2098-01-12', '_cw_place' => 'Test place C', '_cw_price' => '3000', '_cw_currency' => 'USD', '_cw_capacity' => '4' ) ) ),
		// Status says upcoming, but the end date was long ago: past by derivation.
		'ws-expired'      => array( 'Workshop expired', cw_test_workshop( array( '_cw_status' => 'upcoming', '_cw_start_date' => '2020-01-03', '_cw_end_date' => '2020-01-10', '_cw_place' => 'Test place D' ) ) ),
		// Password-protected workshop: must stay out of lists and show no facts.
		'ws-protected'    => array( 'Workshop protected', array_merge( cw_test_workshop( array( '_cw_start_date' => '2099-07-01', '_cw_end_date' => '2099-07-08', '_cw_place' => 'Test place P', '_cw_price' => '1111', '_cw_capacity' => '5', '_cw_summary' => 'Protected summary.' ) ), array( 'post_password' => 'cw-test-password' ) ) ),
		// End date before the start date: the end is ignored.
		'ws-badend'       => array( 'Workshop bad end', cw_test_workshop( array( '_cw_start_date' => '2099-06-10', '_cw_end_date' => '2099-06-01', '_cw_place' => 'Test place E' ) ) ),
		// An ordinary page, used by the save-handler tests.
		'plain-save'      => array( 'Plain save', array() ),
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
		echo '<div class="cw-test-part"><div class="wrap">';
		if ( 'card' === $part ) {
			echo '<ul class="workshop-list">';
			get_template_part( 'template-parts/workshop-card', null, array( 'post_id' => $page( 0 ) ) );
			echo '</ul>';
		} else {
			get_template_part( 'template-parts/facts', null, array( 'post_id' => $page( 0 ), 'compact' => 'facts-compact' === $part ) );
		}
		echo '</div></div>';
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

// More test endpoints (front page).
add_action( 'template_redirect', function () {
	if ( ! is_front_page() ) {
		return;
	}
	// /?cw_test_llmsline=<slug> prints the /llms.txt lines for one workshop, without the cached body.
	if ( isset( $_GET['cw_test_llmsline'] ) ) {
		header( 'Content-Type: text/plain' );
		$p = get_page_by_path( sanitize_title( wp_unslash( $_GET['cw_test_llmsline'] ) ) );
		echo $p ? implode( "\n", cw_llms_workshop( $p ) ) : 'none'; // phpcs:ignore
		exit;
	}
	// /?cw_test_range=<start>,<end>[&fmt=<date_format>] prints cw_format_date_range().
	if ( isset( $_GET['cw_test_range'] ) ) {
		header( 'Content-Type: text/plain' );
		if ( isset( $_GET['fmt'] ) ) {
			$fmt = wp_unslash( $_GET['fmt'] );
			add_filter( 'pre_option_date_format', function () use ( $fmt ) { return $fmt; } );
		}
		list( $a, $b ) = array_pad( explode( ',', wp_unslash( $_GET['cw_test_range'] ), 2 ), 2, '' );
		echo '[' . cw_format_date_range( '' === $a ? null : $a, '' === $b ? null : $b ) . ']'; // phpcs:ignore
		exit;
	}
	// /?cw_test_save=1&as=admin|subscriber&nonce=good|bad|none&template=1&f=<json> runs the meta box
	// save handler on the page "plain-save" and prints the stored meta as JSON (null = no row).
	if ( isset( $_GET['cw_test_save'] ) ) {
		header( 'Content-Type: application/json' );
		$post = get_page_by_path( 'plain-save' );
		$id   = $post->ID;
		foreach ( array_keys( cw_workshop_meta_defs() ) as $key ) {
			delete_post_meta( $id, $key );
		}
		if ( isset( $_GET['seed'] ) ) {
			foreach ( json_decode( wp_unslash( $_GET['seed'] ), true ) as $k => $v ) {
				update_post_meta( $id, $k, $v );
			}
		}
		if ( ! empty( $_GET['template'] ) ) {
			update_post_meta( $id, '_wp_page_template', 'templates/workshop.php' );
		}
		if ( 'subscriber' === ( $_GET['as'] ?? 'admin' ) ) {
			$u = get_user_by( 'login', 'cw_sub' );
			$uid = $u ? $u->ID : wp_insert_user( array( 'user_login' => 'cw_sub', 'user_pass' => wp_generate_password(), 'role' => 'subscriber' ) );
		} else {
			$uid = get_users( array( 'role' => 'administrator', 'number' => 1, 'fields' => 'ID' ) )[0];
		}
		wp_set_current_user( $uid );
		$_POST = json_decode( wp_unslash( $_GET['f'] ?? '{}' ), true );
		$n = $_GET['nonce'] ?? 'good';
		if ( 'good' === $n ) {
			$_POST['cw_workshop_nonce'] = wp_create_nonce( 'cw_save_workshop' );
		} elseif ( 'bad' === $n ) {
			$_POST['cw_workshop_nonce'] = 'not-a-nonce';
		}
		cw_save_workshop_meta( $id );
		$out = array();
		foreach ( array_keys( cw_workshop_meta_defs() ) as $key ) {
			$out[ $key ] = metadata_exists( 'post', $id, $key ) ? get_post_meta( $id, $key, true ) : null;
		}
		delete_post_meta( $id, '_wp_page_template' );
		echo wp_json_encode( $out );
		exit;
	}
} );

// ---------------------------------------------------------------------------------------------
// Shared components (Task 6b): a local test image, content pages and the /?cw_test_comp= endpoint.
// ---------------------------------------------------------------------------------------------

/**
 * Writes a plain grey greyscale PNG using only zlib, so the fixtures need no image extension.
 */
function cw_test_png( string $path, int $w, int $h ): void {
	$raw   = str_repeat( "\0" . str_repeat( chr( 64 ), $w ), $h );
	$chunk = function ( $type, $data ) {
		return pack( 'N', strlen( $data ) ) . $type . $data . pack( 'N', crc32( $type . $data ) );
	};
	file_put_contents( $path, "\x89PNG\r\n\x1a\n" . $chunk( 'IHDR', pack( 'NNCCCCC', $w, $h, 8, 0, 0, 0, 0 ) ) . $chunk( 'IDAT', gzcompress( $raw, 9 ) ) . $chunk( 'IEND', '' ) ); // phpcs:ignore
}

/**
 * Returns the id of the local test attachment (1600x900 with five smaller sizes), creating it once.
 */
function cw_test_image(): int {
	static $id = 0;
	if ( $id ) {
		return $id;
	}
	$existing = get_page_by_path( 'cw-test-hero', OBJECT, 'attachment' );
	if ( $existing && file_exists( (string) get_attached_file( $existing->ID ) ) ) {
		$id = (int) $existing->ID;
		return $id;
	}
	$dir    = wp_upload_dir();
	$sub    = ltrim( $dir['subdir'], '/' );
	$sizes  = array(
		'medium'       => array( 300, 169 ),
		'medium_large' => array( 768, 432 ),
		'large'        => array( 1024, 576 ),
		'cw-hero'      => array( 1280, 720 ),
		'cw-card'      => array( 800, 450 ),
		'cw-thumb'     => array( 400, 225 ),
	);
	$file   = $dir['path'] . '/cw-test-hero.png';
	cw_test_png( $file, 1600, 900 );
	$meta   = array( 'width' => 1600, 'height' => 900, 'file' => $sub . '/cw-test-hero.png', 'sizes' => array(), 'image_meta' => array() );
	foreach ( $sizes as $name => $wh ) {
		$name_file = sprintf( 'cw-test-hero-%dx%d.png', $wh[0], $wh[1] );
		cw_test_png( $dir['path'] . '/' . $name_file, $wh[0], $wh[1] );
		$meta['sizes'][ $name ] = array( 'file' => $name_file, 'width' => $wh[0], 'height' => $wh[1], 'mime-type' => 'image/png' );
	}
	$id = (int) wp_insert_attachment( array( 'post_mime_type' => 'image/png', 'post_title' => 'cw-test-hero', 'post_name' => 'cw-test-hero', 'post_status' => 'inherit' ), $file );
	wp_update_attachment_metadata( $id, $meta );
	return $id;
}

/**
 * Block markup that uses every core block the components styles: a wide table and a 60-character word included.
 */
function cw_test_blocks_content( int $img_id ): string {
	$src   = (string) wp_get_attachment_image_url( $img_id, 'large' );
	$img   = function () use ( $img_id, $src ) {
		return "<!-- wp:image {\"id\":{$img_id},\"sizeSlug\":\"large\",\"linkDestination\":\"none\"} -->\n<figure class=\"wp-block-image size-large\"><img src=\"{$src}\" alt=\"\" class=\"wp-image-{$img_id}\"/></figure>\n<!-- /wp:image -->\n\n";
	};
	$cells = '';
	for ( $i = 1; $i <= 12; $i++ ) {
		$cells .= "<td>Column{$i}withalongword</td>";
	}
	$head = str_replace( 'td>', 'th>', str_replace( '<td>', '<th>', $cells ) );
	return "<!-- wp:paragraph -->\n<p>Paragraph with a <a href=\"/calendar/\">link inside the text</a> and more words to make the line long enough to wrap on a phone.</p>\n<!-- /wp:paragraph -->\n\n"
		. "<!-- wp:heading -->\n<h2 class=\"wp-block-heading\"><a href=\"/contact/\">Linked heading</a></h2>\n<!-- /wp:heading -->\n\n"
		. "<!-- wp:heading {\"level\":3} -->\n<h3 class=\"wp-block-heading\">Third level</h3>\n<!-- /wp:heading -->\n\n"
		. "<!-- wp:list -->\n<ul class=\"wp-block-list\"><!-- wp:list-item -->\n<li>One <a href=\"/calendar/\">list link</a></li>\n<!-- /wp:list-item --><!-- wp:list-item -->\n<li>Two</li>\n<!-- /wp:list-item --></ul>\n<!-- /wp:list -->\n\n"
		. "<!-- wp:quote -->\n<blockquote class=\"wp-block-quote\"><!-- wp:paragraph -->\n<p>A quote that someone said.</p>\n<!-- /wp:paragraph --><cite>A. Person, Student</cite></blockquote>\n<!-- /wp:quote -->\n\n"
		. $img()
		. "<!-- wp:image {\"id\":{$img_id},\"sizeSlug\":\"large\",\"linkDestination\":\"none\"} -->\n<figure class=\"wp-block-image size-large\"><img src=\"{$src}\" alt=\"\" class=\"wp-image-{$img_id}\"/><figcaption class=\"wp-element-caption\">An image caption</figcaption></figure>\n<!-- /wp:image -->\n\n"
		. "<!-- wp:gallery {\"linkTo\":\"none\"} -->\n<figure class=\"wp-block-gallery has-nested-images columns-default is-cropped\">" . $img() . $img() . $img() . "</figure>\n<!-- /wp:gallery -->\n\n"
		. "<!-- wp:table -->\n<figure class=\"wp-block-table\"><table><thead><tr>{$head}</tr></thead><tbody><tr>{$cells}</tr></tbody></table></figure>\n<!-- /wp:table -->\n\n"
		. "<!-- wp:details -->\n<details class=\"wp-block-details\"><summary>A summary line</summary><!-- wp:paragraph -->\n<p>Hidden text.</p>\n<!-- /wp:paragraph --></details>\n<!-- /wp:details -->\n\n"
		. "<!-- wp:buttons -->\n<div class=\"wp-block-buttons\"><!-- wp:button -->\n<div class=\"wp-block-button\"><a class=\"wp-block-button__link wp-element-button\" href=\"/contact/\">Button</a></div>\n<!-- /wp:button --></div>\n<!-- /wp:buttons -->\n\n"
		. "<!-- wp:separator -->\n<hr class=\"wp-block-separator has-alpha-channel-opacity\"/>\n<!-- /wp:separator -->\n\n"
		. "<!-- wp:media-text {\"mediaId\":{$img_id},\"mediaType\":\"image\"} -->\n<div class=\"wp-block-media-text is-stacked-on-mobile\"><figure class=\"wp-block-media-text__media\"><img src=\"{$src}\" alt=\"\" class=\"wp-image-{$img_id} size-full\"/></figure><div class=\"wp-block-media-text__content\"><!-- wp:paragraph -->\n<p>Media and text.</p>\n<!-- /wp:paragraph --></div></div>\n<!-- /wp:media-text -->\n\n"
		. "<!-- wp:group {\"align\":\"wide\"} -->\n<div class=\"wp-block-group alignwide\"><!-- wp:paragraph -->\n<p>A wide group.</p>\n<!-- /wp:paragraph --></div>\n<!-- /wp:group -->\n\n"
		. "<!-- wp:paragraph -->\n<p>" . str_repeat( 'W', 60 ) . "</p>\n<!-- /wp:paragraph -->";
}

// Content fixtures that need the test image: a block page, a classic (no blocks) page and a page with a thumbnail.
add_action( 'init', function () {
	if ( get_page_by_path( 'blocks' ) && get_page_by_path( 'classic' ) && get_page_by_path( 'thumb-page' ) ) {
		return;
	}
	$img = cw_test_image();
	$new = array(
		'blocks'     => array( 'Blocks', cw_test_blocks_content( $img ), array() ),
		'classic'    => array( 'Classic', '<p>Classic content with a <a href="/contact/">plain link</a>.</p><table><tr><td>' . str_repeat( 'Wide', 40 ) . '</td><td>Two</td></tr></table><p>' . str_repeat( 'W', 60 ) . '</p>', array() ),
		'thumb-page' => array( 'Thumb page', '<p>Excerpt text for the card.</p>', array( 'meta_input' => array( '_thumbnail_id' => $img ) ) ),
	);
	foreach ( $new as $slug => $def ) {
		if ( ! get_page_by_path( $slug ) ) {
			wp_insert_post( array_merge( array( 'post_type' => 'page', 'post_status' => 'publish', 'post_name' => $slug, 'post_title' => $def[0], 'post_content' => $def[1] ), $def[2] ) );
		}
	}
	flush_rewrite_rules( false );
}, 20 );

// Test endpoint (front page): /?cw_test_comp=head|closing|video|card|postcard|pagination|empty|blocks&a=<json>
// renders one shared component inside the theme shell. "image_id":"hero" means the test attachment;
// "facts_slug" becomes facts_post_id; "content":1 loads content.css as a content page does.
add_action( 'template_redirect', function () {
	if ( ! is_front_page() || ! isset( $_GET['cw_test_comp'] ) ) {
		return;
	}
	$comp = sanitize_key( wp_unslash( $_GET['cw_test_comp'] ) );
	$a    = json_decode( wp_unslash( $_GET['a'] ?? '{}' ), true );
	$a    = is_array( $a ) ? $a : array();
	foreach ( array( 'image_id', 'poster_id' ) as $k ) {
		if ( isset( $a[ $k ] ) && 'hero' === $a[ $k ] ) {
			$a[ $k ] = cw_test_image();
		}
	}
	if ( isset( $a['facts_slug'] ) ) {
		$p = get_page_by_path( sanitize_key( $a['facts_slug'] ) );
		$a['facts_post_id'] = $p ? $p->ID : 0;
		unset( $a['facts_slug'] );
	}
	// The front page template has its own CSS set (Task 7); these endpoints keep the content-page set they were written against.
	add_filter( 'cw_css_for_request', function () { return array( 'content', 'workshop' ); }, 20 );
	// The front page's map does not load these; register them here unless the test asks for none (guard test).
	if ( empty( $_GET['noreg'] ) ) {
		if ( in_array( $comp, array( 'card', 'postcard', 'pagination', 'empty' ), true ) ) {
			cw_page_css( 'cards' );
		}
		if ( 'video' === $comp ) {
			cw_page_css( 'video' );
		}
	}
	get_header();
	echo '<div class="cw-test-part">';
	switch ( $comp ) {
		case 'head':
			cw_page_head( $a );
			break;
		case 'closing':
			cw_closing( $a );
			break;
		case 'video':
			echo '<div class="wrap" data-test-out>';
			echo 'vimeo' === ( $a['fn'] ?? '' ) ? cw_vimeo_facade( (string) ( $a['url'] ?? '' ), (int) ( $a['poster_id'] ?? 0 ), (string) ( $a['title'] ?? '' ) ) : cw_video_facade( (string) ( $a['url'] ?? '' ), (int) ( $a['poster_id'] ?? 0 ), (string) ( $a['title'] ?? '' ) ); // phpcs:ignore
			echo '</div>';
			break;
		case 'card':
			echo '<div class="wrap"><ul class="cards">';
			get_template_part( 'template-parts/card', null, $a );
			echo '</ul></div>';
			break;
		case 'postcard':
			$q = new WP_Query( array( 'post_type' => 'page', 'name' => sanitize_key( $_GET['slug'] ?? '' ) ) ); // phpcs:ignore
			echo '<div class="wrap"><div class="post-list">';
			while ( $q->have_posts() ) {
				$q->the_post();
				get_template_part( 'template-parts/post-card' );
			}
			wp_reset_postdata();
			echo '</div></div>';
			break;
		case 'pagination':
			$q = new WP_Query( array( 'post_type' => 'page', 'posts_per_page' => (int) ( $_GET['per'] ?? 2 ), 'paged' => (int) ( $_GET['paged'] ?? 2 ) ) ); // phpcs:ignore
			get_template_part( 'template-parts/pagination', null, array( 'query' => $q ) );
			break;
		case 'empty':
			get_template_part( 'template-parts/empty-state', null, $a );
			break;
		case 'blocks':
			$p = get_page_by_path( 'blocks' );
			echo '<section data-section="body" class="body"><div class="wrap"><div class="entry-content">' . apply_filters( 'the_content', $p->post_content ) . '</div></div></section>'; // phpcs:ignore
			break;
	}
	echo '</div>';
	get_footer();
	exit;
} );

// A password-protected workshop whose status is past: must stay out of the past list.
add_action( 'init', function () {
	if ( get_page_by_path( 'ws-protected-past' ) ) {
		return;
	}
	wp_insert_post( array(
		'post_type' => 'page', 'post_status' => 'publish', 'post_name' => 'ws-protected-past',
		'post_title' => 'Workshop protected past', 'post_password' => 'cw-test-password',
		'meta_input' => array( '_wp_page_template' => 'templates/workshop.php', '_cw_status' => 'past', '_cw_start_date' => '2097-01-01', '_cw_place' => 'Test place Q' ),
	) );
}, 11 );

// /?cw_test_cache=1 lists, creates a workshop page, lists again, changes it, lists again, deletes it.
add_action( 'template_redirect', function () {
	if ( ! is_front_page() || ! isset( $_GET['cw_test_cache'] ) ) {
		return;
	}
	header( 'Content-Type: application/json' );
	$slugs = function ( $status ) {
		return array_map( function ( $p ) { return $p->post_name; }, cw_get_workshops( $status ) );
	};
	$out    = array( 'before' => $slugs( 'upcoming' ) );
	$id     = wp_insert_post( array( 'post_type' => 'page', 'post_status' => 'publish', 'post_name' => 'ws-cache-tmp', 'post_title' => 'Cache tmp', 'meta_input' => array( '_wp_page_template' => 'templates/workshop.php', '_cw_start_date' => '2099-01-01' ) ) );
	$out['created'] = $slugs( 'upcoming' );
	update_post_meta( $id, '_cw_status', 'past' );
	$out['past_meta'] = array( $slugs( 'upcoming' ), $slugs( 'past' ) );
	update_post_meta( $id, '_cw_status', 'upcoming' );
	update_post_meta( $id, '_wp_page_template', 'default' );
	$out['template_removed'] = $slugs( 'upcoming' );
	wp_delete_post( $id, true );
	$out['deleted'] = $slugs( 'any' );
	echo wp_json_encode( $out );
	exit;
} );

// Archive fixtures: three posts in one category, so the blog archive and a paged archive render.
add_action( 'init', function () {
	if ( get_page_by_path( 'cw-post-one', OBJECT, 'post' ) ) {
		return;
	}
	$cat = wp_insert_term( 'Buenos Aires', 'category', array( 'slug' => 'buenos-aires' ) );
	$cat = is_wp_error( $cat ) ? (int) get_term_by( 'slug', 'buenos-aires', 'category' )->term_id : (int) $cat['term_id'];
	foreach ( array( 'one', 'two', 'three' ) as $n ) {
		wp_insert_post( array( 'post_type' => 'post', 'post_status' => 'publish', 'post_name' => 'cw-post-' . $n, 'post_title' => 'Post ' . $n, 'post_content' => 'Body of post ' . $n . '.', 'post_category' => array( $cat ) ) );
	}
	flush_rewrite_rules( false );
}, 30 );

// /?cw_test_cta_json=1 prints the call-to-action helpers' output; /?cw_test_minify=<n> prints cw_minify_css() of a fixed input.
add_action( 'template_redirect', function () {
	if ( ! is_front_page() ) {
		return;
	}
	if ( isset( $_GET['cw_test_cta_json'] ) ) {
		header( 'Content-Type: application/json' );
		echo wp_json_encode( array( 'primary' => cw_primary_cta(), 'secondary' => cw_secondary_cta() ) );
		exit;
	}
	if ( isset( $_GET['cw_test_minify'] ) ) {
		$inputs = array(
			"a::before { content: \", \" ; color : red }",
			"a[title=\"a: b\"] , b { margin : 0 }",
			":root { --x: ; --y: 1px; }",
			".i { background: url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'%3E%3C/svg%3E\"); }\n.j { background: url(data:image/png;base64,AAAA==) }",
			"/* a { color: red } */\n.k {\n  color: blue;\n}\n",
		);
		header( 'Content-Type: application/json' );
		echo wp_json_encode( array_map( 'cw_minify_css', $inputs ) );
		exit;
	}
} );

// ---------------------------------------------------------------------------------------------
// Front page (Task 7): hero and panel images, testimonials, state switches and endpoints.
// ---------------------------------------------------------------------------------------------

/**
 * Ids of four local test attachments: the Task 6b test image and three clones that share its files.
 *
 * @return int[]
 */
function cw_test_image_set(): array {
	static $ids = array();
	if ( $ids ) {
		return $ids;
	}
	$base = cw_test_image();
	$ids  = array( $base );
	for ( $n = 2; $n <= 4; $n++ ) {
		$slug = 'cw-test-hero-' . $n;
		$row  = get_page_by_path( $slug, OBJECT, 'attachment' );
		if ( $row ) {
			$ids[] = (int) $row->ID;
			continue;
		}
		$file = get_attached_file( $base );
		$id   = (int) wp_insert_attachment( array( 'post_mime_type' => 'image/png', 'post_title' => $slug, 'post_name' => $slug, 'post_status' => 'inherit' ), $file );
		wp_update_attachment_metadata( $id, wp_get_attachment_metadata( $base ) );
		$ids[] = $id;
	}
	return $ids;
}

/**
 * True when ?cw_test_home= lists the given state (comma separated): noimg, nostats, badstats, nowork, notest.
 */
function cw_test_home_state( string $state ): bool {
	return isset( $_GET['cw_test_home'] ) && in_array( $state, explode( ',', sanitize_text_field( wp_unslash( $_GET['cw_test_home'] ) ) ), true );
}

// Default fixture state: four hero photos and three panel photos (through the older comma-separated mods,
// which the theme reads when no slot is set). States: noimg (none), badimg (a missing id and a non-image post),
// p1 p2 p3 (fewer hero photos), slots (media-control slots 1 and 3 of the hero, slot 2 of the panels).
function cw_test_bad_ids(): string {
	$page = get_page_by_path( 'contact' );
	return '999999999,' . ( $page ? $page->ID : 1 );
}
add_filter( 'theme_mod_cw_hero_images', function ( $value ) {
	if ( cw_test_home_state( 'noimg' ) ) {
		return '';
	}
	if ( cw_test_home_state( 'badimg' ) ) {
		return cw_test_bad_ids();
	}
	foreach ( array( 'p1' => 1, 'p2' => 2, 'p3' => 3 ) as $state => $n ) {
		if ( cw_test_home_state( $state ) ) {
			return implode( ',', array_slice( cw_test_image_set(), 0, $n ) );
		}
	}
	return implode( ',', cw_test_image_set() );
} );
add_filter( 'theme_mod_cw_panel_images', function ( $value ) {
	if ( cw_test_home_state( 'noimg' ) ) {
		return '';
	}
	if ( cw_test_home_state( 'badimg' ) ) {
		return cw_test_bad_ids();
	}
	return implode( ',', array_slice( cw_test_image_set(), 0, 3 ) );
} );
foreach ( array( 'cw_hero_image_1' => 0, 'cw_hero_image_3' => 1, 'cw_panel_image_2' => 2 ) as $cw_key => $cw_n ) {
	add_filter( 'theme_mod_' . $cw_key, function ( $value ) use ( $cw_n ) {
		return cw_test_home_state( 'slots' ) ? cw_test_image_set()[ $cw_n ] : $value;
	} );
}
add_filter( 'theme_mod_cw_stats', function ( $value ) {
	if ( cw_test_home_state( 'nostats' ) ) {
		return '';
	}
	return cw_test_home_state( 'badstats' ) ? '{not json' : $value;
} );
// ?cw_test_home=nowork hides every workshop page; notest hides every testimonial.
add_filter( 'posts_pre_query', function ( $posts, $query ) {
	if ( cw_test_home_state( 'nowork' ) && 'page' === $query->get( 'post_type' ) && $query->get( 'meta_query' ) ) {
		return array();
	}
	if ( cw_test_home_state( 'notest' ) && 'cw_testimonial' === $query->get( 'post_type' ) ) {
		return array();
	}
	return $posts;
}, 10, 2 );

// Testimonial fixtures. The post type registers on init 5, so the flush above and below runs after it.
add_action( 'init', function () {
	if ( ! post_type_exists( 'cw_testimonial' ) || get_page_by_path( 't-one', OBJECT, 'cw_testimonial' ) ) {
		return;
	}
	$poster = cw_test_image();
	$rows   = array(
		't-one'   => array( 'Quote one', 'First quote text with a few words.', 'First Student, Test course', '12345678', 1 ),
		't-two'   => array( 'Quote two', 'Second quote text.', 'Second Student', '23456789', 2 ),
		't-three' => array( 'Quote three', 'Third quote text, no video. <em>Emphasis</em> <a href="https://example.com/">link</a><img src="https://example.com/x.png"><script>alert(1)</script>', 'Third Student', '', 3 ),
		't-video' => array( 'Video only', '', 'Video Student, Other course', '34567890', 4 ),
	);
	foreach ( $rows as $slug => $r ) {
		$meta = array( '_cw_attribution' => $r[2] );
		if ( '' !== $r[3] ) {
			$meta['_cw_vimeo_id']  = $r[3];
			$meta['_thumbnail_id'] = $poster;
		}
		wp_insert_post( array( 'post_type' => 'cw_testimonial', 'post_status' => 'publish', 'post_name' => $slug, 'post_title' => $r[0], 'post_content' => $r[1], 'menu_order' => $r[4], 'meta_input' => $meta ) );
	}
	flush_rewrite_rules( false );
}, 20 );

// Test endpoints (front page): /?cw_test_home_san=hero|panel|stats|link|vimeo&v=<value> prints a sanitizer result;
// /?cw_test_cpt=1 prints the testimonial post type flags; /?cw_test_tsave=1&as=&nonce=&f=<json> runs the meta box save.
add_action( 'template_redirect', function () {
	if ( ! is_front_page() ) {
		return;
	}
	if ( isset( $_GET['cw_test_home_san'], $_GET['v'] ) ) {
		$v   = wp_unslash( $_GET['v'] );
		$map = array(
			'hero'  => 'cw_sanitize_hero_images',
			'panel' => 'cw_sanitize_panel_images',
			'stats' => 'cw_sanitize_stats',
			'link'  => 'cw_sanitize_link',
			'vimeo' => 'cw_sanitize_vimeo_id',
		);
		header( 'Content-Type: text/plain' );
		$fn = $map[ sanitize_key( $_GET['cw_test_home_san'] ) ] ?? '';
		echo $fn ? $fn( $v ) : 'unknown'; // phpcs:ignore
		exit;
	}
	if ( isset( $_GET['cw_test_cpt'] ) ) {
		$o = get_post_type_object( 'cw_testimonial' );
		header( 'Content-Type: application/json' );
		echo wp_json_encode( array(
			'exists'             => (bool) $o,
			'public'             => $o ? $o->public : null,
			'show_ui'            => $o ? $o->show_ui : null,
			'publicly_queryable' => $o ? $o->publicly_queryable : null,
			'meta'               => array_keys( get_registered_meta_keys( 'post', 'cw_testimonial' ) ),
			'testimonials'       => array_map( function ( $t ) { return array( $t['attribution'], $t['vimeo_id'], (bool) $t['quote'] ); }, cw_get_testimonials() ),
		) );
		exit;
	}
	// /?cw_test_wsbox=<slug> prints the "Workshop details" meta box for that page.
	if ( isset( $_GET['cw_test_wsbox'] ) ) {
		header( 'Content-Type: text/html' );
		$p = get_page_by_path( sanitize_title( wp_unslash( $_GET['cw_test_wsbox'] ) ) );
		if ( $p ) {
			cw_workshop_meta_box( $p );
		}
		exit;
	}
	// /?cw_test_tbox=1 prints the testimonial meta box for a post that has the given video date (v).
	if ( isset( $_GET['cw_test_tbox'] ) ) {
		header( 'Content-Type: text/html' );
		$id = wp_insert_post( array( 'post_type' => 'cw_testimonial', 'post_status' => 'draft', 'post_title' => 'Box test', 'post_name' => 'box-test-' . wp_rand() ) );
		if ( isset( $_GET['v'] ) ) {
			update_post_meta( $id, '_cw_video_date', wp_unslash( $_GET['v'] ) );
		}
		cw_testimonial_meta_box( get_post( $id ) );
		wp_delete_post( $id, true );
		exit;
	}
	if ( isset( $_GET['cw_test_tsave'] ) ) {
		header( 'Content-Type: application/json' );
		$id = wp_insert_post( array( 'post_type' => 'cw_testimonial', 'post_status' => 'draft', 'post_title' => 'Save test', 'post_name' => 'save-test-' . wp_rand() ) );
		if ( 'subscriber' === ( $_GET['as'] ?? 'admin' ) ) {
			$u   = get_user_by( 'login', 'cw_sub' );
			$uid = $u ? $u->ID : wp_insert_user( array( 'user_login' => 'cw_sub', 'user_pass' => wp_generate_password(), 'role' => 'subscriber' ) );
		} else {
			$uid = get_users( array( 'role' => 'administrator', 'number' => 1, 'fields' => 'ID' ) )[0];
		}
		wp_set_current_user( $uid );
		$_POST = json_decode( wp_unslash( $_GET['f'] ?? '{}' ), true );
		$n     = $_GET['nonce'] ?? 'good';
		if ( 'good' === $n ) {
			$_POST['cw_testimonial_nonce'] = wp_create_nonce( 'cw_save_testimonial_' . $id );
		} elseif ( 'bad' === $n ) {
			$_POST['cw_testimonial_nonce'] = 'not-a-nonce';
		}
		cw_save_testimonial_meta( $id );
		$out = array();
		foreach ( array( '_cw_attribution', '_cw_vimeo_id', '_cw_video_date' ) as $key ) {
			$out[ $key ] = metadata_exists( 'post', $id, $key ) ? get_post_meta( $id, $key, true ) : null;
		}
		wp_delete_post( $id, true );
		echo wp_json_encode( $out );
		exit;
	}
} );

// ---------------------------------------------------------------------------------------------
// Workshop template (Task 8): a full workshop, long titles, a protected full workshop, an embeds page
// and a log of requests the theme tries to make to video hosts.
// ---------------------------------------------------------------------------------------------

/**
 * Block content for the full workshop: every optional region as ordinary blocks, a Vimeo embed block,
 * a bare YouTube line, images and a gallery.
 */
function cw_test_workshop_content( int $img_id ): string {
	$src = (string) wp_get_attachment_image_url( $img_id, 'large' );
	$img = function () use ( $img_id, $src ) {
		return "<!-- wp:image {\"id\":{$img_id},\"sizeSlug\":\"large\",\"linkDestination\":\"none\"} -->\n<figure class=\"wp-block-image size-large\"><img src=\"{$src}\" alt=\"\" class=\"wp-image-{$img_id}\"/></figure>\n<!-- /wp:image -->\n\n";
	};
	$p = function ( $t ) {
		return "<!-- wp:paragraph -->\n<p>{$t}</p>\n<!-- /wp:paragraph -->\n\n";
	};
	$h = function ( $t, $l = 2 ) {
		$lvl = 2 === $l ? '' : " {\"level\":{$l}}";
		return "<!-- wp:heading{$lvl} -->\n<h{$l} class=\"wp-block-heading\">{$t}</h{$l}>\n<!-- /wp:heading -->\n\n";
	};
	return $p( 'Intro paragraph with a <a href="/calendar/">link inside the text</a> that wraps on a phone.' )
		. $img()
		. "<!-- wp:group {\"className\":\"region-card\"} -->\n<div class=\"wp-block-group region-card\">" . $h( 'Instructor' ) . $p( 'Instructor paragraph.' ) . "</div>\n<!-- /wp:group -->\n\n"
		. $h( 'Itinerary' )
		. "<!-- wp:list -->\n<ul class=\"wp-block-list\"><!-- wp:list-item -->\n<li>Day one <a href=\"/contact/\">list link</a></li>\n<!-- /wp:list-item --><!-- wp:list-item -->\n<li>Day two</li>\n<!-- /wp:list-item --></ul>\n<!-- /wp:list -->\n\n"
		. $h( 'Week one', 3 ) . $p( 'Week one text.' )
		. $h( 'Policies' )
		. "<!-- wp:details -->\n<details class=\"wp-block-details\"><summary>Cancellation</summary><!-- wp:paragraph -->\n<p>Policy text.</p>\n<!-- /wp:paragraph --></details>\n<!-- /wp:details -->\n\n"
		. $h( 'Video' )
		. "<!-- wp:embed {\"url\":\"https://vimeo.com/76979871\",\"type\":\"video\",\"providerNameSlug\":\"vimeo\",\"responsive\":true,\"className\":\"wp-embed-aspect-16-9 wp-has-aspect-ratio\"} -->\n<figure class=\"wp-block-embed is-type-video is-provider-vimeo wp-block-embed-vimeo wp-embed-aspect-16-9 wp-has-aspect-ratio\"><div class=\"wp-block-embed__wrapper\">\nhttps://vimeo.com/76979871\n</div></figure>\n<!-- /wp:embed -->\n\n"
		. "\nhttps://www.youtube.com/watch?v=dQw4w9WgXcQ\n\n"
		. $h( 'Testimonials' )
		. "<!-- wp:quote -->\n<blockquote class=\"wp-block-quote\"><!-- wp:paragraph -->\n<p>A quote that someone said.</p>\n<!-- /wp:paragraph --><cite>A. Person, Student</cite></blockquote>\n<!-- /wp:quote -->\n\n"
		. "<!-- wp:gallery {\"linkTo\":\"none\"} -->\n<figure class=\"wp-block-gallery has-nested-images columns-default is-cropped\">" . $img() . $img() . "</figure>\n<!-- /wp:gallery -->";
}

add_action( 'init', function () {
	if ( get_page_by_path( 'ws-full' ) && get_page_by_path( 'ws-protected-full' ) && get_page_by_path( 'embeds' ) ) {
		return;
	}
	$img  = cw_test_image();
	$meta = array( '_wp_page_template' => 'templates/workshop.php', '_thumbnail_id' => $img );
	$new  = array(
		'ws-full'           => array( 'Workshop full', cw_test_workshop_content( $img ), array_merge( $meta, array( '_cw_start_date' => '2099-03-02', '_cw_end_date' => '2099-03-09', '_cw_place' => 'Test place F', '_cw_price' => '5100', '_cw_currency' => 'USD', '_cw_capacity' => '7', '_cw_summary' => 'Full summary sentence.' ) ), '' ),
		'ws-past-full'      => array( 'Workshop past full', cw_test_workshop_content( $img ), array_merge( $meta, array( '_cw_status' => 'past', '_cw_start_date' => '2098-03-02', '_cw_summary' => 'Past full summary.' ) ), '' ),
		'ws-long'           => array( 'A very long workshop title that goes on about shooting editing and telling stories about real people', '<p>Body.</p>', array( '_wp_page_template' => 'templates/workshop.php' ), '' ),
		'ws-long-unbroken'  => array( str_repeat( 'Cinewright', 9 ), '<p>Body.</p>', array( '_wp_page_template' => 'templates/workshop.php' ), '' ),
		'ws-protected-full' => array( 'Workshop protected full', '<p>Locked body text.</p>', array_merge( $meta, array( '_cw_status' => 'past', '_cw_start_date' => '2097-02-02', '_cw_place' => 'Test place R', '_cw_price' => '2222', '_cw_summary' => 'Locked summary.' ) ), 'cw-test-password' ),
		'embeds'            => array( 'Embeds', "<p>Before.</p>\n\nhttps://vimeo.com/76979871\n\n<p>Middle.</p>\n\nhttps://youtu.be/dQw4w9WgXcQ\n\n<p>After.</p>", array(), '' ),
	);
	foreach ( $new as $slug => $def ) {
		if ( get_page_by_path( $slug ) ) {
			continue;
		}
		wp_insert_post( array( 'post_type' => 'page', 'post_status' => 'publish', 'post_name' => $slug, 'post_title' => $def[0], 'post_content' => $def[1], 'meta_input' => $def[2], 'post_password' => $def[3] ) );
	}
}, 22 );

// Requests the server tries to make to video hosts are logged and blocked.
add_filter( 'pre_http_request', function ( $pre, $args, $url ) {
	$host = (string) wp_parse_url( $url, PHP_URL_HOST );
	if ( preg_match( '/vimeo|youtube|youtu\.be|ytimg/i', $host ) ) {
		$log   = get_option( 'cw_test_http_log', array() );
		$log[] = $url;
		update_option( 'cw_test_http_log', $log, false );
		return new WP_Error( 'cw_test_blocked', 'Blocked in tests.' );
	}
	return $pre;
}, 10, 3 );

// /?cw_test_http=get|reset prints or clears the log; /?cw_test_oembed=<url> prints wp_oembed_get() for the URL.
add_action( 'template_redirect', function () {
	if ( ! is_front_page() ) {
		return;
	}
	if ( isset( $_GET['cw_test_http'] ) ) {
		header( 'Content-Type: application/json' );
		if ( 'reset' === $_GET['cw_test_http'] ) {
			delete_option( 'cw_test_http_log' );
		}
		echo wp_json_encode( get_option( 'cw_test_http_log', array() ) );
		exit;
	}
	if ( isset( $_GET['cw_test_oembed'] ) ) {
		header( 'Content-Type: text/html' );
		$r = wp_oembed_get( esc_url_raw( wp_unslash( $_GET['cw_test_oembed'] ) ) );
		echo false === $r ? 'FALSE' : $r; // phpcs:ignore
		exit;
	}
} );

// Task 7 fix round 1 endpoints (front page): /?cw_test_notice=<slug>&as=admin|editor prints the front-page notice
// for that page; /?cw_test_img=1 prints the image filter results; /?cw_test_front_blocks=1 prints 1 when the
// front page's own content has blocks.
add_action( 'template_redirect', function () {
	if ( ! is_front_page() ) {
		return;
	}
	if ( isset( $_GET['cw_test_notice'] ) ) {
		$p = get_page_by_path( sanitize_key( wp_unslash( $_GET['cw_test_notice'] ) ) );
		if ( 'editor' === ( $_GET['as'] ?? 'admin' ) ) {
			$u   = get_user_by( 'login', 'cw_ed' );
			$uid = $u ? $u->ID : wp_insert_user( array( 'user_login' => 'cw_ed', 'user_pass' => wp_generate_password(), 'role' => 'editor' ) );
		} else {
			$uid = get_users( array( 'role' => 'administrator', 'number' => 1, 'fields' => 'ID' ) )[0];
		}
		wp_set_current_user( $uid );
		header( 'Content-Type: text/html' );
		cw_front_page_notice( $p ? $p->ID : 0 );
		exit;
	}
	if ( isset( $_GET['cw_test_img'] ) ) {
		header( 'Content-Type: application/json' );
		echo wp_json_encode( array(
			'supports' => wp_image_editor_supports( array( 'mime_type' => 'image/webp' ) ),
			'jpeg'     => apply_filters( 'image_editor_output_format', array(), 'a.jpg', 'image/jpeg' ),
			'png'      => apply_filters( 'image_editor_output_format', array(), 'a.png', 'image/png' ),
			'q_webp'   => apply_filters( 'wp_editor_set_quality', 82, 'image/webp' ),
			'q_jpeg'   => apply_filters( 'wp_editor_set_quality', 82, 'image/jpeg' ),
			'q_png'    => apply_filters( 'wp_editor_set_quality', 82, 'image/png' ),
		) );
		exit;
	}
	if ( isset( $_GET['cw_test_front_blocks'] ) ) {
		header( 'Content-Type: text/plain' );
		echo has_blocks( get_post( (int) get_option( 'page_on_front' ) ) ) ? '1' : '0';
		exit;
	}
} );

// ---------------------------------------------------------------------------------------------
// Workshop template fix round 1: other embeds, pasted embeds, cached embeds, editor contexts.
// ---------------------------------------------------------------------------------------------

// Any other remote request is logged in the same list and blocked (WordPress's own API is left alone).
add_filter( 'pre_http_request', function ( $pre, $args, $url ) {
	$host = strtolower( (string) wp_parse_url( $url, PHP_URL_HOST ) );
	if ( '' === $host || in_array( $host, array( '127.0.0.1', 'localhost' ), true ) || preg_match( '/wordpress\.org$|w\.org$/', $host ) || preg_match( '/vimeo|youtube|youtu\.be|ytimg/i', $host ) ) {
		return $pre;
	}
	$log   = get_option( 'cw_test_http_log', array() );
	$log[] = $url;
	update_option( 'cw_test_http_log', $log, false );
	return new WP_Error( 'cw_test_blocked', 'Blocked in tests.' );
}, 9, 3 );

add_action( 'init', function () {
	if ( get_page_by_path( 'embeds-other' ) && get_page_by_path( 'embeds-pasted' ) && get_page_by_path( 'embeds-cached' ) && get_page_by_path( 'big-image' ) ) {
		return;
	}
	$img   = cw_test_image();
	$src   = (string) wp_get_attachment_image_url( $img, 'large' );
	$pages = array(
		'embeds-other'  => array( 'Embeds other', "<p>Before.</p>\n\nhttps://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC\n\n<p>Middle.</p>\n\nhttps://vimeo.com/showcase/1234567\n\n<p>Then.</p>\n\nhttps://www.youtube.com/playlist?list=PLabcdefghijk\n\n<p>After.</p>" ),
		'embeds-pasted' => array( 'Embeds pasted', "<p>Before.</p>\n<iframe src=\"https://player.vimeo.com/video/76979871\" width=\"640\" height=\"360\"></iframe>\n<p><iframe src=\"https://www.google.com/maps/embed?pb=!1m18\" width=\"600\" height=\"450\"></iframe></p>\n<script src=\"https://widgets.example.com/widget.js\"></script>\n<iframe src=\"/block-page/\" title=\"Same origin\"></iframe>\n<p>After.</p>" ),
		'embeds-cached' => array( 'Embeds cached', "<p>Before.</p>\n\nhttps://vimeo.com/76979871\n\n<p>After.</p>" ),
		'big-image'     => array( 'Big image', "<p>Intro.</p>\n<img src=\"{$src}\" alt=\"\" class=\"wp-image-{$img}\" />\n<p>After.</p>" ),
	);
	kses_remove_filters(); // Pasted iframes and scripts must survive the insert, as they do for an editor.
	foreach ( $pages as $slug => $def ) {
		if ( ! get_page_by_path( $slug ) ) {
			wp_insert_post( array( 'post_type' => 'page', 'post_status' => 'publish', 'post_name' => $slug, 'post_title' => $def[0], 'post_content' => $def[1] ) );
		}
	}
	kses_init_filters();
	// Seed the oEmbed cache the way core does, with an iframe, as an old Elementor-era page would hold.
	$cached = get_page_by_path( 'embeds-cached' );
	if ( $cached && ! get_post_meta( $cached->ID, '_cw_test_seeded', true ) ) {
		global $wp_embed, $post;
		$post = $cached; // phpcs:ignore WordPress.WP.GlobalVariablesOverride
		$wp_embed->post_ID = $cached->ID;
		$seed = function () {
			return '<iframe src="https://player.vimeo.com/video/76979871" width="640" height="360"></iframe>';
		};
		add_filter( 'wp_doing_ajax', '__return_true' );
		add_filter( 'pre_oembed_result', $seed, 1 );
		$wp_embed->shortcode( array(), 'https://vimeo.com/76979871' );
		remove_filter( 'pre_oembed_result', $seed, 1 );
		remove_filter( 'wp_doing_ajax', '__return_true' );
		update_post_meta( $cached->ID, '_cw_test_seeded', '1' );
	}
}, 23 );

// /?cw_test_ctx=front|admin|ajax|rest&u=<url>: wp_oembed_get() for a URL in that context. Prints the result and the blocked requests.
// /?cw_test_cached=1: whether the cached page holds an iframe in an _oembed_ meta row.
add_action( 'template_redirect', function () {
	if ( ! is_front_page() ) {
		return;
	}
	if ( isset( $_GET['cw_test_cached'] ) ) {
		header( 'Content-Type: application/json' );
		$p    = get_page_by_path( 'embeds-cached' );
		$rows = array();
		foreach ( (array) get_post_meta( $p->ID ) as $k => $v ) {
			if ( 0 === strpos( $k, '_oembed_' ) ) {
				$rows[] = $v[0];
			}
		}
		echo wp_json_encode( $rows );
		exit;
	}
	if ( ! isset( $_GET['cw_test_ctx'] ) ) {
		return;
	}
	delete_option( 'cw_test_http_log' );
	$ctx = sanitize_key( wp_unslash( $_GET['cw_test_ctx'] ) );
	if ( 'admin' === $ctx ) {
		require_once ABSPATH . 'wp-admin/includes/class-wp-screen.php';
		require_once ABSPATH . 'wp-admin/includes/screen.php';
		set_current_screen( 'dashboard' );
	} elseif ( 'ajax' === $ctx ) {
		add_filter( 'wp_doing_ajax', '__return_true' );
	} elseif ( 'rest' === $ctx ) {
		define( 'REST_REQUEST', true );
	}
	header( 'Content-Type: application/json' );
	$r = wp_oembed_get( esc_url_raw( wp_unslash( $_GET['u'] ) ) );
	echo wp_json_encode( array( 'front_end' => cw_is_front_end(), 'result' => $r, 'log' => get_option( 'cw_test_http_log', array() ) ) );
	exit;
} );

// ---------------------------------------------------------------------------------------------
// Task 12 (structured data): fixtures and test-only switches. Kept in one block at the end.
// ---------------------------------------------------------------------------------------------

// ?cw_test_seo=1 pretends an SEO plugin that prints its own schema graph is active.
add_filter( 'cw_seo_plugin_active', function ( $active ) {
	return isset( $_GET['cw_test_seo'] ) ? true : $active;
} );

// ?cw_test_logo=1 sets the test image as the custom logo.
add_filter( 'theme_mod_custom_logo', function ( $value ) {
	return isset( $_GET['cw_test_logo'] ) ? cw_test_image() : $value;
} );

// ?cw_test_vdate=future gives the first testimonial video a video date in the future.
add_filter( 'get_post_metadata', function ( $value, $post_id, $key ) {
	if ( '_cw_video_date' === $key && isset( $_GET['cw_test_vdate'] ) && 'future' === $_GET['cw_test_vdate'] && 't-one' === get_post_field( 'post_name', $post_id ) ) {
		return array( '2099-01-01' );
	}
	return $value;
}, 10, 3 );

// ?cw_test_graph=extra adds one node (with an empty value) through the cw_schema_graph filter.
add_filter( 'cw_schema_graph', function ( $graph ) {
	if ( isset( $_GET['cw_test_graph'] ) ) {
		$graph[] = array( '@type' => 'Thing', '@id' => home_url( '/#extra' ), 'name' => 'Extra node', 'description' => '' );
	}
	return $graph;
} );

add_action( 'init', function () {
	if ( get_page_by_path( 'sch-noprice' ) && get_page_by_path( 'sch-parent' ) ) {
		return;
	}
	$work = array( '_wp_page_template' => 'templates/workshop.php' );
	$rows = array(
		// Date and place, no price, no capacity, no summary.
		'sch-noprice' => array( 'Schema no price', array( 'meta_input' => array_merge( $work, array( '_cw_start_date' => '2099-04-01', '_cw_end_date' => '2099-04-05', '_cw_place' => 'Test place N' ) ) ) ),
		// A title that tries to close the script element (stored the way the editor stores it).
		'sch-xss'     => array( 'Evil &lt;/script&gt;&lt;script&gt;alert(1)&lt;/script&gt; workshop', array( 'meta_input' => array_merge( $work, array( '_cw_start_date' => '2099-08-01', '_cw_place' => 'Test place X', '_cw_price' => '100' ) ) ) ),
		'sch-parent'  => array( 'Schema parent', array() ),
	);
	foreach ( $rows as $slug => $def ) {
		if ( ! get_page_by_path( $slug ) ) {
			wp_insert_post( array_merge( array( 'post_type' => 'page', 'post_status' => 'publish', 'post_name' => $slug, 'post_title' => $def[0] ), $def[1] ) );
		}
	}
	$parent = get_page_by_path( 'sch-parent' );
	if ( $parent && ! get_page_by_path( 'sch-parent/sch-child' ) ) {
		$child = wp_insert_post( array( 'post_type' => 'page', 'post_status' => 'publish', 'post_name' => 'sch-child', 'post_title' => 'Schema child', 'post_parent' => $parent->ID ) );
		if ( $child && ! is_wp_error( $child ) ) {
			wp_insert_post( array( 'post_type' => 'page', 'post_status' => 'publish', 'post_name' => 'sch-grand', 'post_title' => 'Schema grandchild', 'post_parent' => $child ) );
		}
	}
	flush_rewrite_rules( false );
}, 26 );

// Video dates: two testimonials with a video get a real date; the third (t-two) has none.
add_action( 'init', function () {
	if ( ! post_type_exists( 'cw_testimonial' ) ) {
		return;
	}
	foreach ( array( 't-one' => '2024-05-06', 't-video' => '2023-11-02' ) as $slug => $date ) {
		$post = get_page_by_path( $slug, OBJECT, 'cw_testimonial' );
		if ( $post && ! get_post_meta( $post->ID, '_cw_video_date', true ) ) {
			update_post_meta( $post->ID, '_cw_video_date', $date );
		}
	}
}, 27 );

// Task 12 fix round 1: ?cw_test_nocurrency=1 hides the stored currency row of every workshop;
// ?cw_test_org=founder sets the "founded" box and a year; ?cw_test_org=noname clears the person's name.
add_filter( 'get_post_metadata', function ( $value, $post_id, $key ) {
	return ( '_cw_currency' === $key && isset( $_GET['cw_test_nocurrency'] ) ) ? false : $value;
}, 10, 3 );
add_filter( 'theme_mod_cw_org_founder_is_founder', function ( $value ) {
	return ( 'founder' === ( $_GET['cw_test_org'] ?? '' ) ) ? true : $value;
} );
add_filter( 'theme_mod_cw_org_founding_year', function ( $value ) {
	return ( 'founder' === ( $_GET['cw_test_org'] ?? '' ) ) ? 2005 : $value;
} );
add_filter( 'theme_mod_cw_org_founder', function ( $value ) {
	return ( 'noname' === ( $_GET['cw_test_org'] ?? '' ) ) ? '' : $value;
} );

// ---------------------------------------------------------------------------------------------
// Task 9 (remaining templates): fixtures and test-only switches. Kept in one block at the end.
// ---------------------------------------------------------------------------------------------

// ?cw_test_user=admin renders the request as the first administrator (no admin bar).
add_action( 'init', function () {
	if ( isset( $_GET['cw_test_user'] ) && 'admin' === $_GET['cw_test_user'] ) {
		$ids = get_users( array( 'role' => 'administrator', 'number' => 1, 'fields' => 'ID' ) );
		if ( $ids ) {
			wp_set_current_user( (int) $ids[0] );
		}
		add_filter( 'show_admin_bar', '__return_false' );
	}
}, 1 );

// ?cw_test_plugin_newsletter=1 registers a [newsletter] shortcode before the theme looks, as a plugin would.
add_action( 'init', function () {
	if ( isset( $_GET['cw_test_plugin_newsletter'] ) ) {
		add_shortcode( 'newsletter', function () { return '<p>PLUGIN NEWSLETTER OUTPUT</p>'; } );
	}
}, 50 );

// Stand-in for the Forminator shortcode: a form with the controls a plugin form has.
add_shortcode( 'forminator_form', function () {
	return '<form class="forminator-ui" method="post" action="#"><div class="forminator-row"><div class="forminator-field"><label for="cwf-name">Name</label><input type="text" id="cwf-name" name="n" placeholder="Your name"></div></div>'
		. '<div class="forminator-field"><label for="cwf-email">Email</label><input type="email" id="cwf-email" name="e"></div>'
		. '<div class="forminator-field"><label for="cwf-sel">Option</label><select id="cwf-sel" name="o"><option>One</option><option>Two</option></select></div>'
		. '<div class="forminator-field"><label for="cwf-msg">Message</label><textarea id="cwf-msg" name="m"></textarea></div>'
		. '<label class="forminator-checkbox"><input type="checkbox" name="c"> I agree</label>'
		. '<span class="forminator-error-message" role="alert">Name is required.</span>'
		. '<button type="submit" class="forminator-button">Register</button></form>';
} );

// ?cw_test_cal=upcoming-empty makes every workshop past; =all-empty removes every workshop from cw_get_workshops().
add_filter( 'get_post_metadata', function ( $value, $post_id, $key ) {
	if ( '_cw_status' === $key && isset( $_GET['cw_test_cal'] ) && 'upcoming-empty' === $_GET['cw_test_cal'] && 'page' === get_post_type( $post_id ) ) {
		return 'past';
	}
	return $value;
}, 10, 3 );
add_filter( 'posts_pre_query', function ( $posts, $query ) {
	if ( isset( $_GET['cw_test_cal'] ) && 'all-empty' === $_GET['cw_test_cal'] && ! $query->is_main_query() && 'page' === $query->get( 'post_type' ) && is_array( $query->get( 'meta_query' ) ) ) {
		return array();
	}
	return $posts;
}, 10, 2 );

// ?cw_test_ppp=1 shows one post per page, so an archive has several pages.
add_filter( 'pre_option_posts_per_page', function ( $value ) {
	return isset( $_GET['cw_test_ppp'] ) ? 1 : $value;
} );

add_action( 'init', function () {
	if ( get_page_by_path( 'tpl-post-b', OBJECT, 'post' ) && get_page_by_path( 'prod-test' ) ) {
		return;
	}
	$img = cw_test_image();
	$cat = wp_insert_term( 'Test notes', 'category', array( 'slug' => 'tpl-notes', 'description' => 'Notes from the field.' ) );
	$cat = is_wp_error( $cat ) ? (int) get_term_by( 'slug', 'tpl-notes', 'category' )->term_id : (int) $cat['term_id'];
	wp_insert_term( 'Test empty', 'category', array( 'slug' => 'tpl-empty' ) );
	$posts = array(
		'tpl-post-a' => array( 'Template post A', '2024-01-10 10:00:00', '<p>Body of post A.</p>', array( '_thumbnail_id' => $img ), array() ),
		'tpl-post-b' => array( 'Template post B', '2024-02-10 10:00:00', "<p>Body of post B with zebraquartz.</p>\n\n<p>Second paragraph.</p>", array(), array( 'tpl-tag' ) ),
		'tpl-post-c' => array( 'Template post C', '2024-03-10 10:00:00', '<p>Body of post C.</p>', array(), array() ),
	);
	foreach ( $posts as $slug => $def ) {
		if ( ! get_page_by_path( $slug, OBJECT, 'post' ) ) {
			wp_insert_post( array( 'post_type' => 'post', 'post_status' => 'publish', 'post_name' => $slug, 'post_title' => $def[0], 'post_date' => $def[1], 'post_date_gmt' => $def[1], 'post_content' => $def[2], 'post_author' => 1, 'post_category' => array( $cat ), 'meta_input' => $def[3], 'tags_input' => $def[4] ) );
		}
	}
	$pages = array(
		'cal-test'    => array( 'Calendar test', '', array( '_wp_page_template' => 'templates/calendar.php' ) ),
		'cal-intro'   => array( 'Calendar intro', '<p>Calendar intro text.</p>', array( '_wp_page_template' => 'templates/calendar.php' ) ),
		'prod-test'   => array( 'Production test', "<p>Production story text.</p>\n\n<h2>Festival</h2>\n\n<p>Shown at a test festival.</p>", array( '_wp_page_template' => 'templates/production.php', '_thumbnail_id' => $img ) ),
		'prod-plain'  => array( 'Production plain', '<p>Plain production text.</p>', array( '_wp_page_template' => 'templates/production.php' ) ),
		'nl-test'     => array( 'Newsletter test', "<!-- wp:shortcode -->\n[newsletter]\n<!-- /wp:shortcode -->", array() ),
		'reg-test'    => array( 'Registration test', "<!-- wp:paragraph -->\n<p>Register below.</p>\n<!-- /wp:paragraph -->\n\n<!-- wp:shortcode -->\n[forminator_form id=\"1\"]\n<!-- /wp:shortcode -->", array() ),
		'h1-page'     => array( 'Heading levels', "<!-- wp:heading {\"level\":1} -->\n<h1 class=\"wp-block-heading\">Inner level one</h1>\n<!-- /wp:heading -->\n\n<!-- wp:heading -->\n<h2 class=\"wp-block-heading\">Inner level two</h2>\n<!-- /wp:heading -->\n\n<!-- wp:heading {\"level\":3} -->\n<h3 class=\"wp-block-heading\">Inner level three</h3>\n<!-- /wp:heading -->", array() ),
		'search-page' => array( 'Search page', '<p>A page that mentions zebraquartz too.</p>', array() ),
	);
	foreach ( $pages as $slug => $def ) {
		if ( ! get_page_by_path( $slug ) ) {
			wp_insert_post( array( 'post_type' => 'page', 'post_status' => 'publish', 'post_name' => $slug, 'post_title' => $def[0], 'post_content' => $def[1], 'meta_input' => $def[2] ) );
		}
	}
	flush_rewrite_rules( false );
}, 40 );

// /?cw_test_h1=front|rest prints a level 1 Heading block as the theme renders it (REST_REQUEST defined for "rest").
add_action( 'template_redirect', function () {
	if ( ! is_front_page() || ! isset( $_GET['cw_test_h1'] ) ) {
		return;
	}
	if ( 'rest' === $_GET['cw_test_h1'] && ! defined( 'REST_REQUEST' ) ) {
		define( 'REST_REQUEST', true );
	}
	header( 'Content-Type: text/plain' );
	echo do_blocks( "<!-- wp:heading {\"level\":1} -->\n<h1 class=\"wp-block-heading\">X</h1>\n<!-- /wp:heading -->" ); // phpcs:ignore
	exit;
} );

// ---------------------------------------------------------------------------------------------
// Task 13 (meta tags, llms.txt, crawler rules): fixtures and test-only switches. Kept in one block at the end.
// ---------------------------------------------------------------------------------------------

// ?cw_test_tagline=<text> sets the site tagline.
add_filter( 'pre_option_blogdescription', function ( $value ) {
	if ( isset( $_GET['cw_test_tagline'] ) ) {
		return sanitize_text_field( wp_unslash( $_GET['cw_test_tagline'] ) );
	}
	// Task 16: while the real-content set is on, the tagline the extraction captured for the live site
	// (stardust/current/_brand-extraction.json, site.tagline); otherwise the stock one, as every other spec expects.
	if ( 'on' === get_option( 'cw_test_real', 'off' ) ) {
		return 'Become a Cinewright! Learn to shoot, edit and tell a story in an exotic location or on-line with MAINE MEDIA WORKSHOPS +College';
	}
	return $value;
} );
// ?cw_test_seo_ppp=1 shows one post per page, so an archive has several pages.
add_filter( 'pre_option_posts_per_page', function ( $value ) {
	return isset( $_GET['cw_test_seo_ppp'] ) ? 1 : $value;
} );
// ?cw_test_public=0 sets "discourage search engines".
add_filter( 'pre_option_blog_public', function ( $value ) {
	return isset( $_GET['cw_test_public'] ) ? sanitize_text_field( wp_unslash( $_GET['cw_test_public'] ) ) : $value;
} );
// ?cw_test_sitemaps=off turns the core sitemaps off.
add_filter( 'wp_sitemaps_enabled', function ( $enabled ) {
	return isset( $_GET['cw_test_sitemaps'] ) && 'off' === $_GET['cw_test_sitemaps'] ? false : $enabled;
} );
// ?cw_test_robots=yoast adds a sitemap line like an SEO plugin prints (core's line stays, as on a real site);
// ?cw_test_robots=dup repeats core's sitemap line.
add_filter( 'robots_txt', function ( $output ) {
	$mode = isset( $_GET['cw_test_robots'] ) ? $_GET['cw_test_robots'] : '';
	if ( 'yoast' === $mode ) {
		$output = rtrim( $output ) . "\n\nSitemap: " . home_url( '/sitemap_index.xml' ) . "\n";
	} elseif ( 'dup' === $mode ) {
		$output = rtrim( $output ) . "\nSitemap: " . home_url( '/wp-sitemap.xml' ) . "\n";
	}
	return $output;
}, 1 );
// ?cw_test_home_url=<url> pretends the site address is another one; ?cw_test_permalink=plain turns pretty permalinks off.
add_filter( 'pre_option_home', function ( $value ) {
	return isset( $_GET['cw_test_home_url'] ) ? esc_url_raw( wp_unslash( $_GET['cw_test_home_url'] ) ) : $value;
} );
add_filter( 'pre_option_permalink_structure', function ( $value ) {
	return isset( $_GET['cw_test_permalink'] ) && 'plain' === $_GET['cw_test_permalink'] ? '' : $value;
} );
// ?cw_test_llms_filter=1 appends a marker line to the llms.txt body.
add_filter( 'cw_llms_txt', function ( $body ) {
	return isset( $_GET['cw_test_llms_filter'] ) ? $body . "\n# filtered\n" : $body;
} );

/**
 * Pages the SEO tests create and delete: slug => [ title, post args, meta ].
 */
function cw_test_seo_defs(): array {
	$img = cw_test_image();
	return array(
		'seo-text'        => array( 'SEO text page', array( 'post_content' => "<!-- wp:heading -->\n<h2>Heading words</h2>\n<!-- /wp:heading -->\n\n<!-- wp:paragraph -->\n<p>[cw_unknown_code a=\"b\"]First paragraph with <strong>bold</strong> text &amp; an entity. It goes on for a while so that the text is longer than one hundred and fifty five characters in total, which forces a cut at a word boundary somewhere near here.</p>\n<!-- /wp:paragraph -->\n\n<!-- wp:paragraph -->\n<p>Second paragraph.</p>\n<!-- /wp:paragraph -->" ), array() ),
		'seo-excerpt'     => array( 'SEO excerpt page', array( 'post_excerpt' => 'Manual excerpt wins over everything else.', 'post_content' => '<p>Content loses.</p>' ), array( '_cw_summary' => 'Summary loses to the excerpt.' ) ),
		'seo-summary'     => array( 'SEO summary page', array( 'post_content' => '<p>Content text that loses.</p>' ), array( '_cw_summary' => 'Summary beats content here.' ) ),
		'seo-protected'   => array( 'SEO protected page', array( 'post_password' => 'cw-test-password', 'post_excerpt' => 'Secret excerpt text.', 'post_content' => '<p>Secret words that must not leak.</p>' ), array( '_cw_summary' => 'Secret summary.', '_thumbnail_id' => $img ) ),
		'seo-empty'       => array( 'SEO empty page', array(), array() ),
		'seo-slots' => array( 'SEO slots page', array( 'post_content' => "<p>PLACEHOLDER</p>\n<p><span data-placeholder=\"true\">Placeholder date</span></p>" ), array() ),
		'seo-mixed'       => array( 'SEO mixed page', array( 'post_content' => "<p>PLACEHOLDER dates go here.</p>\n<p>Real sentence after.</p>" ), array() ),
		'seo-quotes'      => array( 'Say "hi" &amp; \'bye\'', array( 'post_excerpt' => 'A "quoted" excerpt with \'single\' marks &amp; an ampersand.', 'post_content' => '<p>Body.</p>' ), array( '_thumbnail_id' => $img ) ),
		'seo-bracket'     => array( '[Sold out] Spain', array( 'post_content' => '<p>A workshop page whose title starts with a bracketed word, with enough text to describe it.</p>' ), array() ),
		'seo-draft'       => array( 'SEO draft page', array( 'post_status' => 'draft', 'post_content' => '<p>Draft text.</p>' ), array() ),
		'seo-private'     => array( 'SEO private page', array( 'post_status' => 'private', 'post_content' => '<p>Private text.</p>' ), array() ),
		'seo-noindex'     => array( 'SEO noindex page', array( 'post_content' => '<p>Noindex text.</p>' ), array( '_yoast_wpseo_meta-robots-noindex' => '1' ) ),
		'seo-post'        => array( 'SEO post', array( 'post_type' => 'post', 'post_content' => '<p>A post with some words in it.</p>' ), array() ),
	);
}

// ?cw_test_seo_op=seed|clean creates or deletes the pages above (the SEO spec cleans up after itself).
// ?cw_test_geo=cached|rename|meta|theme_mod|delete|unflush|reflush|path tests the llms.txt cache and request matching.
// Runs on wp_loaded: core defers a rewrite flush until then.
add_action( 'wp_loaded', function () {
	if ( isset( $_GET['cw_test_seo_op'] ) ) {
		$op = sanitize_key( wp_unslash( $_GET['cw_test_seo_op'] ) );
		foreach ( cw_test_seo_defs() as $slug => $def ) {
			foreach ( get_posts( array( 'name' => $slug, 'post_type' => array( 'page', 'post' ), 'post_status' => 'any', 'posts_per_page' => -1, 'suppress_filters' => true ) ) as $old ) {
				wp_delete_post( $old->ID, true );
			}
			if ( 'seed' === $op ) {
				wp_insert_post( array_merge( array( 'post_type' => 'page', 'post_status' => 'publish', 'post_name' => $slug, 'post_title' => $def[0], 'meta_input' => $def[2] ), $def[1] ) );
			}
		}
		header( 'Content-Type: application/json' );
		echo wp_json_encode( array( 'op' => $op ) );
		exit;
	}
	if ( ! isset( $_GET['cw_test_geo'] ) ) {
		return;
	}
	$op  = sanitize_key( wp_unslash( $_GET['cw_test_geo'] ) );
	$get = function ( $k ) {
		return isset( $_GET[ $k ] ) ? wp_unslash( $_GET[ $k ] ) : '';
	};
	$out = array();
	if ( 'cached' === $op ) {
		$out['cached'] = false !== get_transient( 'cw_llms_txt' );
	} elseif ( 'rename' === $op ) {
		$p = get_page_by_path( sanitize_key( $get( 'slug' ) ) );
		wp_update_post( array( 'ID' => $p->ID, 'post_title' => sanitize_text_field( $get( 'title' ) ) ) );
		$out['ok'] = true;
	} elseif ( 'meta' === $op ) {
		$p = get_page_by_path( sanitize_key( $get( 'slug' ) ) );
		update_post_meta( $p->ID, sanitize_key( $get( 'key' ) ), sanitize_text_field( $get( 'value' ) ) );
		$out['ok'] = true;
	} elseif ( 'theme_mod' === $op ) {
		if ( '' === $get( 'value' ) ) {
			remove_theme_mod( sanitize_key( $get( 'key' ) ) );
		} else {
			set_theme_mod( sanitize_key( $get( 'key' ) ), sanitize_text_field( $get( 'value' ) ) );
		}
		$out['ok'] = true;
	} elseif ( 'blogname' === $op ) {
		update_option( 'blogname', sanitize_text_field( $get( 'value' ) ) );
		$out['ok'] = true;
	} elseif ( 'delete' === $op ) {
		$p = get_page_by_path( sanitize_key( $get( 'slug' ) ), OBJECT, array( 'page', 'post' ) );
		wp_delete_post( $p->ID, true );
		$out['ok'] = true;
	} elseif ( 'unflush' === $op ) {
		// Stored rewrite rules that predate the theme: the llms.txt rule is gone.
		$rules = get_option( 'rewrite_rules' );
		unset( $rules['^llms\.txt$'] );
		update_option( 'rewrite_rules', $rules );
		$out['has_rule'] = isset( $rules['^llms\.txt$'] );
	} elseif ( 'reflush' === $op ) {
		flush_rewrite_rules( false );
		$out['has_rule'] = isset( get_option( 'rewrite_rules' )['^llms\.txt$'] );
	} elseif ( 'rule' === $op ) {
		$out['has_rule'] = isset( get_option( 'rewrite_rules' )['^llms\.txt$'] );
	} elseif ( 'path' === $op ) {
		$out['match'] = cw_llms_is_request( $get( 'uri' ), $get( 'home' ) );
	} elseif ( 'supports' === $op ) {
		// Task 17: can an editor write a page's description (the Excerpt box)?
		$out['page_excerpt'] = post_type_supports( 'page', 'excerpt' );
	}
	header( 'Content-Type: application/json' );
	echo wp_json_encode( $out );
	exit;
}, 20 );
// End of the Task 13 block.

// ---------------------------------------------------------------------------------------------
// Task 9 fix round 1: locked calendar, locked post, default-category post, block-inserted form.
// ---------------------------------------------------------------------------------------------
add_action( 'init', function () {
	if ( get_page_by_path( 'tpl-locked-post', OBJECT, 'post' ) && get_page_by_path( 'cal-locked' ) ) {
		return;
	}
	if ( ! get_page_by_path( 'tpl-locked-post', OBJECT, 'post' ) ) {
		wp_insert_post( array( 'post_type' => 'post', 'post_status' => 'publish', 'post_name' => 'tpl-locked-post', 'post_title' => 'Locked template post', 'post_date' => '2025-02-01 10:00:00', 'post_date_gmt' => '2025-02-01 10:00:00', 'post_password' => 'cw-test-password', 'post_excerpt' => 'quokkasecret excerpt', 'post_content' => '<p>Body with quokkaprotect inside.</p>', 'post_author' => 1 ) );
		wp_insert_post( array( 'post_type' => 'post', 'post_status' => 'publish', 'post_name' => 'tpl-post-default', 'post_title' => 'Default category post', 'post_date' => '2025-01-01 10:00:00', 'post_date_gmt' => '2025-01-01 10:00:00', 'post_content' => '<p>Default category body.</p>', 'post_author' => 1 ) );
	}
	$pages = array(
		'cal-locked' => array( 'Calendar locked', '<p>Locked calendar body.</p>', array( '_wp_page_template' => 'templates/calendar.php' ), 'cw-test-password' ),
		'form-block' => array( 'Form block', "<!-- wp:forminator/forms {\"module_id\":\"1\"} /-->", array(), '' ),
	);
	foreach ( $pages as $slug => $d ) {
		if ( ! get_page_by_path( $slug ) ) {
			wp_insert_post( array( 'post_type' => 'page', 'post_status' => 'publish', 'post_name' => $slug, 'post_title' => $d[0], 'post_content' => $d[1], 'meta_input' => $d[2], 'post_password' => $d[3] ) );
		}
	}
	flush_rewrite_rules( false );
}, 41 );

// ---------------------------------------------------------------------------------------------
// Task 9 fix round 1: locked calendar, locked post, default-category post, block-inserted form.
// ---------------------------------------------------------------------------------------------
add_action( 'init', function () {
	if ( get_page_by_path( 'tpl-locked-post', OBJECT, 'post' ) && get_page_by_path( 'cal-locked' ) ) {
		return;
	}
	if ( ! get_page_by_path( 'tpl-locked-post', OBJECT, 'post' ) ) {
		wp_insert_post( array( 'post_type' => 'post', 'post_status' => 'publish', 'post_name' => 'tpl-locked-post', 'post_title' => 'Locked template post', 'post_date' => '2025-02-01 10:00:00', 'post_date_gmt' => '2025-02-01 10:00:00', 'post_password' => 'cw-test-password', 'post_excerpt' => 'quokkasecret excerpt', 'post_content' => '<p>Body with quokkaprotect inside.</p>', 'post_author' => 1 ) );
		wp_insert_post( array( 'post_type' => 'post', 'post_status' => 'publish', 'post_name' => 'tpl-post-default', 'post_title' => 'Default category post', 'post_date' => '2025-01-01 10:00:00', 'post_date_gmt' => '2025-01-01 10:00:00', 'post_content' => '<p>Default category body.</p>', 'post_author' => 1 ) );
	}
	$pages = array(
		'cal-locked' => array( 'Calendar locked', '<p>Locked calendar body.</p>', array( '_wp_page_template' => 'templates/calendar.php' ), 'cw-test-password' ),
		'form-block' => array( 'Form block', "<!-- wp:forminator/forms {\"module_id\":\"1\"} /-->", array(), '' ),
	);
	foreach ( $pages as $slug => $d ) {
		if ( ! get_page_by_path( $slug ) ) {
			wp_insert_post( array( 'post_type' => 'page', 'post_status' => 'publish', 'post_name' => $slug, 'post_title' => $d[0], 'post_content' => $d[1], 'meta_input' => $d[2], 'post_password' => $d[3] ) );
		}
	}
	flush_rewrite_rules( false );
}, 41 );

// ---------------------------------------------------------------------------------------------
// Importer (Task 14). /?cw_test_imp=1 with a POST field q = JSON. The importer needs an
// administrator, an editor and a nonce, so the handler functions are driven from here: q.op is
// reset | info | run; for run, q.kind is plan | import | screen | count | real_files |
// testimonials_plan | testimonials_import. q.as = admin|editor|subscriber|none, q.nonce =
// good|bad|none|other-action, q.manifest = array or "real", q.files = name => content (replaces the
// theme's content files), q.seed = posts to create first, q.observe = posts to report afterwards.
// ---------------------------------------------------------------------------------------------

/** Acting user id for the importer tests. */
function cw_test_imp_user( string $as ): int {
	$map = array(
		'editor'     => array( 'cw_imp_editor', 'editor' ),
		'subscriber' => array( 'cw_sub', 'subscriber' ),
	);
	if ( 'none' === $as ) {
		return 0;
	}
	if ( isset( $map[ $as ] ) ) {
		$u = get_user_by( 'login', $map[ $as ][0] );
		return $u ? (int) $u->ID : (int) wp_insert_user( array( 'user_login' => $map[ $as ][0], 'user_pass' => wp_generate_password(), 'role' => $map[ $as ][1] ) );
	}
	return (int) get_users( array( 'role' => 'administrator', 'number' => 1, 'fields' => 'ID' ) )[0];
}

/** Creates the posts listed in q.seed (slashed, as wp_insert_post expects). */
function cw_test_imp_seed( array $seed ): void {
	foreach ( $seed as $s ) {
		$args = array(
			'post_type'    => $s['type'] ?? 'page',
			'post_status'  => $s['status'] ?? 'publish',
			'post_name'    => $s['slug'],
			'post_title'   => $s['title'] ?? $s['slug'],
			'post_content' => $s['content'] ?? '',
			'menu_order'   => (int) ( $s['menu_order'] ?? 0 ),
		);
		if ( ! empty( $s['trashed'] ) ) {
			$args['post_status'] = 'publish';
		}
		if ( ! empty( $s['date'] ) ) {
			$args['post_date']     = $s['date'];
			$args['post_date_gmt'] = get_gmt_from_date( $s['date'] );
		}
		if ( ! empty( $s['as_child_of'] ) ) {
			$parent = get_page_by_path( $s['as_child_of'] );
			$args['post_parent'] = $parent ? $parent->ID : 0;
		}
		$id = wp_insert_post( wp_slash( $args ), true );
		if ( is_wp_error( $id ) ) {
			continue;
		}
		foreach ( (array) ( $s['meta'] ?? array() ) as $k => $v ) {
			update_post_meta( $id, $k, wp_slash( $v ) );
		}
		if ( ! empty( $s['trashed'] ) ) {
			wp_trash_post( $id );
		}
	}
}

/** One observed post: found, fields, all meta, and the contents of its revisions. */
function cw_test_imp_observe( array $o ): array {
	$posts = get_posts( array( 'name' => $o['slug'], 'post_type' => $o['type'] ?? 'page', 'post_status' => array( 'publish', 'draft', 'private', 'pending', 'future' ), 'posts_per_page' => 1, 'suppress_filters' => true ) );
	if ( ! $posts ) {
		return array( 'found' => false );
	}
	$p    = $posts[0];
	$meta = array();
	foreach ( get_post_meta( $p->ID ) as $k => $v ) {
		$meta[ $k ] = $v[0];
	}
	return array(
		'found'      => true,
		'id'         => $p->ID,
		'status'     => $p->post_status,
		'content'    => $p->post_content,
		'title'      => $p->post_title,
		'name'       => $p->post_name,
		'author'     => (int) $p->post_author,
		'date'       => $p->post_date,
		'parent'     => (int) $p->post_parent,
		'menu_order' => (int) $p->menu_order,
		'template'   => (string) get_post_meta( $p->ID, '_wp_page_template', true ),
		'meta'       => $meta ? $meta : new stdClass(),
		'revisions'  => array_map( function ( $r ) { return $r->post_content; }, array_values( wp_get_post_revisions( $p->ID ) ) ),
	);
}

add_action( 'template_redirect', function () {
	if ( ! isset( $_GET['cw_test_imp'] ) ) {
		return;
	}
	global $wpdb;
	nocache_headers();
	header( 'Content-Type: application/json' );
	$q   = json_decode( wp_unslash( $_POST['q'] ?? '{}' ), true );
	$q   = is_array( $q ) ? $q : array();
	$out = array();
	$op  = $q['op'] ?? 'run';

	if ( 'reset' === $op ) {
		$names = array();
		foreach ( (array) ( $q['slugs'] ?? array() ) as $slug ) {
			$names[] = $slug;
			$names[] = $slug . '__trashed';
		}
		$ids = array();
		if ( $names ) {
			$in  = implode( ',', array_fill( 0, count( $names ), '%s' ) );
			$ids = $wpdb->get_col( $wpdb->prepare( "SELECT ID FROM {$wpdb->posts} WHERE post_name IN ($in) AND post_type NOT IN ('revision','attachment')", $names ) ); // phpcs:ignore
		}
		foreach ( (array) ( $q['titles'] ?? array() ) as $title ) {
			$ids = array_merge( $ids, $wpdb->get_col( $wpdb->prepare( "SELECT ID FROM {$wpdb->posts} WHERE post_title = %s AND post_type = 'cw_testimonial'", $title ) ) ); // phpcs:ignore
		}
		foreach ( array_unique( $ids ) as $id ) {
			wp_delete_post( (int) $id, true );
		}
		echo wp_json_encode( array( 'result' => array( 'deleted' => count( array_unique( $ids ) ) ) ) );
		exit;
	}

	if ( 'info' === $op ) {
		$id   = cw_test_image();
		$meta = wp_get_attachment_metadata( $id );
		$rel  = (string) get_post_meta( $id, '_wp_attached_file', true );
		$dir  = dirname( $rel );
		echo wp_json_encode( array( 'result' => array(
			'id'           => $id,
			'relative'     => $rel,
			'sizeRelative' => ( '.' === $dir ? '' : $dir . '/' ) . $meta['sizes']['medium']['file'],
			'baseurl'      => wp_get_upload_dir()['baseurl'],
		) ) );
		exit;
	}

	if ( ! function_exists( 'cw_importer_request' ) ) {
		echo wp_json_encode( array( 'result' => array( 'ok' => false, 'error' => 'importer not loaded' ), 'posts' => new stdClass(), 'testimonials' => new stdClass() ) );
		exit;
	}

	$kind = $q['kind'] ?? 'plan';
	$as   = $q['as'] ?? 'admin';
	// Seeds are made by an administrator, whoever acts afterwards.
	wp_set_current_user( cw_test_imp_user( 'admin' ) );
	cw_test_imp_seed( (array) ( $q['seed'] ?? array() ) );
	$uid = cw_test_imp_user( $as );
	wp_set_current_user( $uid );

	$manifest = ( isset( $q['manifest'] ) && 'real' !== $q['manifest'] ) ? $q['manifest'] : null;
	$reader   = null;
	if ( isset( $q['files'] ) ) {
		$files  = (array) $q['files'];
		$reader = function ( $file ) use ( $files ) {
			return array_key_exists( $file, $files ) ? $files[ $file ] : new WP_Error( 'cw_missing', 'File not found.' );
		};
	}
	$items   = array_key_exists( 'items', $q ) ? $q['items'] : null;
	$action  = ( 'testimonials_import' === $kind || 'cw_import_testimonials' === ( $q['action'] ?? '' ) ) ? 'cw_import_testimonials' : 'cw_import';
	$n       = $q['nonce'] ?? 'good';
	$request = array( 'cw_entries' => (array) ( $q['selected'] ?? array() ) );
	if ( 'good' === $n ) {
		$request['_wpnonce'] = wp_create_nonce( $action );
	} elseif ( 'other-action' === $n ) {
		$request['_wpnonce'] = wp_create_nonce( 'cw_other' );
	} elseif ( 'bad' === $n ) {
		$request['_wpnonce'] = 'not-a-nonce';
	}
	if ( array_key_exists( 'revisions', $q ) ) {
		$keep = false === $q['revisions'] ? 0 : (int) $q['revisions'];
		add_filter( 'wp_revisions_to_keep', function () use ( $keep ) { return $keep; }, 99 );
	}
	if ( isset( $q['backup_suffix'] ) ) {
		add_filter( 'cw_importer_backup_suffix', function () use ( $q ) { return (string) $q['backup_suffix']; } );
	}
	$strip = function ( $rows ) {
		if ( is_wp_error( $rows ) ) {
			return array( 'error' => 'manifest', 'message' => $rows->get_error_message() );
		}
		foreach ( $rows as &$row ) {
			unset( $row['content'], $row['file'] );
		}
		return $rows;
	};

	switch ( $kind ) {
		case 'count':
			foreach ( array( 'page', 'post', 'cw_testimonial' ) as $t ) {
				$out[ $t ] = (array) wp_count_posts( $t );
			}
			break;
		case 'plan':
			$out = $strip( cw_importer_plan( $manifest, $reader ) );
			break;
		case 'screen':
			require_once ABSPATH . 'wp-admin/includes/template.php';
			ob_start();
			cw_importer_render_screen( $manifest, $reader );
			$out = array( 'html' => ob_get_clean() );
			break;
		case 'import':
			$out = cw_importer_request( $request, $manifest, $reader );
			$out['user'] = $uid;
			$out['trashed_untouched'] = true;
			foreach ( (array) ( $q['seed'] ?? array() ) as $s ) {
				if ( ! empty( $s['trashed'] ) ) {
					$t = get_posts( array( 'name' => $s['slug'] . '__trashed', 'post_type' => $s['type'] ?? 'page', 'post_status' => 'trash', 'posts_per_page' => 1 ) );
					$out['trashed_untouched'] = $out['trashed_untouched'] && $t && $t[0]->post_content === $s['content'];
				}
			}
			break;
		case 'real_files':
			$m = cw_importer_load_manifest();
			if ( is_wp_error( $m ) ) {
				$out = array( 'manifest_error' => $m->get_error_message(), 'count' => 0, 'checked' => 0, 'problems' => new stdClass() );
				break;
			}
			$problems = array();
			$checked  = 0;
			foreach ( $m as $e ) {
				if ( empty( $e['file'] ) ) {
					continue;
				}
				++$checked;
				$c = cw_importer_read_file( $e['file'] );
				if ( is_wp_error( $c ) ) {
					$problems[ $e['slug'] ] = $c->get_error_message();
					continue;
				}
				$why = cw_importer_check_content( $c );
				if ( '' !== $why ) {
					$problems[ $e['slug'] ] = $why;
				}
			}
			$out = array( 'manifest_error' => null, 'count' => count( $m ), 'checked' => $checked, 'problems' => (object) $problems );
			break;
		case 'testimonials_plan':
			$out = cw_importer_testimonials_plan( $items );
			$out = is_wp_error( $out ) ? array( 'error' => 'data', 'message' => $out->get_error_message() ) : $out;
			break;
		case 'testimonials_import':
			$out = cw_importer_testimonials_request( $request, $items );
			break;
		case 'admin_post':
			// The real handler through do_action( 'admin_post_cw_import' ): the redirect and wp_die are
			// captured and printed from the shutdown hook, because both end the request.
			$act = $q['action'] ?? 'cw_import';
			$_POST = wp_slash( array( 'action' => $act, 'cw_entries' => (array) ( $q['selected'] ?? array() ) ) + ( isset( $request['_wpnonce'] ) ? array( '_wpnonce' => $request['_wpnonce'] ) : array() ) );
			$cap = array( 'redirect' => null, 'died' => null );
			add_filter( 'wp_redirect', function ( $location ) use ( &$cap ) { $cap['redirect'] = $location; return false; } );
			add_filter( 'wp_die_handler', function () use ( &$cap ) {
				return function ( $message, $title = '', $args = array() ) use ( &$cap ) {
					$cap['died'] = array( 'message' => is_string( $message ) ? wp_strip_all_tags( $message ) : '', 'status' => (int) ( is_array( $args ) ? ( $args['response'] ?? 500 ) : 500 ) );
					exit;
				};
			} );
			$observe = (array) ( $q['observe'] ?? array() );
			register_shutdown_function( function () use ( &$cap, $uid, $observe ) {
				$posts = array();
				foreach ( $observe as $o ) {
					$posts[ ( $o['type'] ?? 'page' ) . ':' . $o['slug'] ] = cw_test_imp_observe( $o );
				}
				$html = '';
				if ( ! empty( $cap['redirect'] ) ) {
					$_GET['cw_done'] = '1';
					require_once ABSPATH . 'wp-admin/includes/template.php';
					wp_set_current_user( $uid );
					ob_start();
					cw_importer_render_results();
					$html = ob_get_clean();
				}
				while ( ob_get_level() ) {
					ob_end_clean();
				}
				header_remove( 'Content-Type' );
				echo wp_json_encode( array( 'result' => array( 'redirect' => $cap['redirect'], 'died' => $cap['died'], 'results_html' => $html ), 'posts' => $posts ? $posts : new stdClass(), 'testimonials' => new stdClass() ) );
			} );
			do_action( 'admin_post_' . $act );
			exit;
		case 'results_escape':
			require_once ABSPATH . 'wp-admin/includes/template.php';
			$_GET['cw_done'] = '1';
			set_transient( 'cw_import_result_' . $uid, array( 'ok' => true, 'error' => '', 'message' => '', 'results' => array( array( 'slug' => 'x', 'title' => '<img src=x onerror=alert(1)>', 'outcome' => 'created', 'message' => '<script>alert(2)</script> & "quoted"', 'post_id' => 0, 'images' => array( 'mapped' => 0, 'unmapped' => array( 'https://example.com/a.jpg?x=<b>' ) ) ) ) ), 60 );
			ob_start();
			cw_importer_render_results();
			$out = array( 'html' => ob_get_clean() );
			break;
	}

	$posts = array();
	foreach ( (array) ( $q['observe'] ?? array() ) as $o ) {
		$posts[ ( $o['type'] ?? 'page' ) . ':' . $o['slug'] ] = cw_test_imp_observe( $o );
	}
	$testimonials = array();
	foreach ( (array) ( $q['observe_testimonials'] ?? array() ) as $title ) {
		$found = get_posts( array( 'post_type' => 'cw_testimonial', 'title' => $title, 'post_status' => array( 'publish', 'draft', 'pending', 'private', 'future' ), 'posts_per_page' => -1, 'orderby' => 'ID', 'order' => 'ASC', 'suppress_filters' => true ) );
		$entry = array( 'count' => count( $found ) );
		if ( $found ) {
			$p     = $found[0];
			$meta  = array();
			foreach ( get_post_meta( $p->ID ) as $k => $v ) {
				$meta[ $k ] = $v[0];
			}
			$entry += array( 'status' => $p->post_status, 'type' => $p->post_type, 'content' => $p->post_content, 'meta' => $meta ? $meta : new stdClass(), 'thumbnail' => (int) get_post_thumbnail_id( $p->ID ) );
		}
		$testimonials[ $title ] = $entry;
	}
	echo wp_json_encode( array( 'result' => $out, 'posts' => $posts ? $posts : new stdClass(), 'testimonials' => $testimonials ? $testimonials : new stdClass() ), JSON_PARTIAL_OUTPUT_ON_ERROR );
	exit;
}, 1 );

// ---------------------------------------------------------------------------------------------
// Task 10 (contact form): fixture pages, a test-only wp_mail logger and switches. Kept in one block at the end.
// ---------------------------------------------------------------------------------------------
add_action( 'init', function () {
	$pages = array(
		'contact-form'  => array( 'Contact form', '' ),
		'contact-intro' => array( 'Contact intro', "<!-- wp:paragraph -->\n<p>Contact intro text.</p>\n<!-- /wp:paragraph -->" ),
	);
	foreach ( $pages as $slug => $d ) {
		if ( ! get_page_by_path( $slug ) ) {
			wp_insert_post( array( 'post_type' => 'page', 'post_status' => 'publish', 'post_name' => $slug, 'post_title' => $d[0], 'post_content' => $d[1], 'meta_input' => array( '_wp_page_template' => 'templates/contact.php' ) ) );
		}
	}
}, 42 );

// Nothing is ever sent: wp_mail() is short-circuited and logged. Mode "fail" makes it return false.
add_filter( 'pre_wp_mail', function ( $pre, $atts ) {
	$log   = get_option( 'cw_test_mail_log', array() );
	$log   = is_array( $log ) ? $log : array();
	$log[] = array(
		'to'      => $atts['to'],
		'subject' => $atts['subject'],
		'message' => $atts['message'],
		'headers' => $atts['headers'],
	);
	update_option( 'cw_test_mail_log', $log, false );
	return 'fail' !== get_option( 'cw_test_mail_mode', 'ok' );
}, 10, 2 );

// The minimum seconds between page load and submission is 0 in tests unless a test asks for the theme's default.
add_filter( 'cw_contact_min_seconds', function ( $seconds ) {
	$mode = get_option( 'cw_test_minsec', '0' );
	return 'default' === $mode ? $seconds : (int) $mode;
} );

// The client id the theme hashes: a test value when a test sets one.
add_filter( 'cw_contact_client_id', function ( $id ) {
	$test = get_option( 'cw_test_client', '' );
	return '' !== $test ? $test : $id;
} );

// /?cw_test_contact=reset|fail|log|minsec0|minsec2|minsec-default|to-<email>|control. Prints JSON.
add_action( 'init', function () {
	if ( ! isset( $_GET['cw_test_contact'] ) ) {
		return;
	}
	$op  = sanitize_text_field( wp_unslash( $_GET['cw_test_contact'] ) );
	$out = array( 'ok' => true );
	if ( 'reset' === $op ) {
		update_option( 'cw_test_mail_log', array(), false );
		update_option( 'cw_test_mail_mode', 'ok', false );
		update_option( 'cw_test_minsec', '0', false );
		remove_theme_mod( 'cw_contact_to' );
		delete_option( 'cw_test_client' );
		if ( function_exists( 'cw_contact_counter_key' ) ) {
			foreach ( array( 'send', 'fail' ) as $scope ) {
				delete_transient( cw_contact_counter_key( $scope ) );
				delete_transient( cw_contact_counter_key( $scope, true ) );
			}
		}
		$early = get_page_by_path( 'ws-early' );
		if ( $early && 'Workshop early' !== $early->post_title ) {
			wp_update_post( array( 'ID' => $early->ID, 'post_title' => 'Workshop early' ) );
		}
	} elseif ( 'reset-mail' === $op ) {
		update_option( 'cw_test_mail_log', array(), false );
	} elseif ( 'fail' === $op ) {
		update_option( 'cw_test_mail_mode', 'fail', false );
	} elseif ( 'minsec2' === $op ) {
		update_option( 'cw_test_minsec', '2', false );
	} elseif ( 'minsec-default' === $op ) {
		update_option( 'cw_test_minsec', 'default', false );
	} elseif ( 0 === strpos( $op, 'client-' ) ) {
		update_option( 'cw_test_client', substr( $op, 7 ), false );
	} elseif ( 'ws-title' === $op ) {
		// Stored with an entity, as the editor saves an ampersand.
		$early = get_page_by_path( 'ws-early' );
		wp_update_post( array( 'ID' => $early->ID, 'post_title' => 'Fish &amp; Chips' ) );
	} elseif ( 'ts-old' === $op ) {
		$t          = time() - 49 * HOUR_IN_SECONDS;
		$out['ts']  = $t . '.' . wp_hash( 'cw_contact_ts|' . $t );
	} elseif ( 'rate-dump' === $op ) {
		$out['key']   = cw_contact_counter_key( 'send' );
		$out['value'] = get_transient( $out['key'] );
		$out['fail']  = get_transient( cw_contact_counter_key( 'fail' ) );
		$out['raw']   = isset( $_SERVER['REMOTE_ADDR'] ) ? $_SERVER['REMOTE_ADDR'] : '';
	} elseif ( 0 === strpos( $op, 'to-' ) ) {
		set_theme_mod( 'cw_contact_to', substr( $op, 3 ) );
	} elseif ( 'control' === $op ) {
		require_once ABSPATH . WPINC . '/class-wp-customize-manager.php';
		$manager = new WP_Customize_Manager();
		do_action( 'customize_register', $manager );
		$setting = $manager->get_setting( 'cw_contact_to' );
		$control = $manager->get_control( 'cw_contact_to' );
		$out     = array(
			'setting'   => (bool) $setting,
			'control'   => $control ? $control->type : null,
			'section'   => $control ? $control->section : null,
			'sanitized' => $setting ? $setting->sanitize( "  Foo@Example.com\n" ) : null,
			'bad'       => $setting ? $setting->sanitize( 'not an email' ) : null,
		);
	}
	$out['admin_email'] = get_option( 'admin_email' );
	$out['log']         = get_option( 'cw_test_mail_log', array() );
	header( 'Content-Type: application/json' );
	echo wp_json_encode( $out ); // phpcs:ignore
	exit;
}, 60 );

// ---------------------------------------------------------------------------------------------
// Task 15: the real Cinewright content, for the accessibility gate and the static snapshot only.
// /?cw_test_real=on creates the manifest's pages (and the testimonials) with the theme's importer, loads the
// needs-review files straight as page content (test only: the importer refuses them until reviewed), assigns each
// page the manifest template and publishes everything. /?cw_test_real=off removes all of it again.
// Gate: nothing happens unless the request asks, so every other spec sees only its own fixtures. Fixture pages whose
// slug the real set also uses (contact, newsletter, ...) are renamed "cwfx-<slug>" while the set is on and restored
// when it is switched off. Everything created is marked with the post meta _cw_test_real.
// ---------------------------------------------------------------------------------------------
function cw_test_real( bool $on ): array {
	global $wpdb;
	$state = (string) get_option( 'cw_test_real', 'off' );
	if ( ( $on && 'on' === $state ) || ( ! $on && 'off' === $state ) ) {
		return array( 'ok' => true, 'state' => $state, 'changed' => false );
	}
	if ( ! function_exists( 'cw_importer_request' ) ) {
		return array( 'ok' => false, 'error' => 'importer not loaded' );
	}
	$admins = get_users( array( 'role' => 'administrator', 'number' => 1, 'fields' => 'ID' ) );
	wp_set_current_user( $admins ? (int) $admins[0] : 1 );

	if ( ! $on ) {
		$real = $wpdb->get_col( "SELECT DISTINCT post_id FROM {$wpdb->postmeta} WHERE meta_key = '_cw_test_real'" ); // phpcs:ignore
		foreach ( $real as $id ) {
			wp_delete_post( (int) $id, true );
		}
		$parked = $wpdb->get_results( "SELECT post_id, meta_value FROM {$wpdb->postmeta} WHERE meta_key = '_cw_test_parked'" ); // phpcs:ignore
		foreach ( $parked as $row ) {
			$wpdb->update( $wpdb->posts, array( 'post_name' => $row->meta_value ), array( 'ID' => (int) $row->post_id ) );
			delete_post_meta( (int) $row->post_id, '_cw_test_parked' );
			clean_post_cache( (int) $row->post_id );
		}
		// Task 16: stand-in uploads (files that are not attachments) and the home photo theme mods.
		foreach ( (array) get_option( 'cw_test_real_files', array() ) as $rel ) {
			wp_delete_file( wp_get_upload_dir()['basedir'] . '/' . $rel );
		}
		delete_option( 'cw_test_real_files' );
		foreach ( array( 'hero', 'panel' ) as $slot ) {
			for ( $i = 1; $i <= 4; $i++ ) {
				remove_theme_mod( "cw_{$slot}_image_{$i}" );
			}
		}
		update_option( 'cw_test_real', 'off', false );
		return array( 'ok' => true, 'state' => 'off', 'changed' => true, 'removed' => count( $real ), 'restored' => count( $parked ) );
	}

	$manifest = cw_importer_load_manifest();
	if ( is_wp_error( $manifest ) ) {
		return array( 'ok' => false, 'error' => $manifest->get_error_message() );
	}
	// 1. Park the fixture pages that share a slug with the real set.
	foreach ( $manifest as $e ) {
		if ( 'skip' === $e['status'] ) {
			continue;
		}
		foreach ( array( 'page', 'post' ) as $type ) {
			$p = get_page_by_path( $e['slug'], OBJECT, $type );
			if ( $p ) {
				$wpdb->update( $wpdb->posts, array( 'post_name' => 'cwfx-' . $e['slug'] ), array( 'ID' => (int) $p->ID ) );
				update_post_meta( $p->ID, '_cw_test_parked', $e['slug'] );
				clean_post_cache( $p->ID );
			}
		}
	}
	$before = $wpdb->get_col( "SELECT ID FROM {$wpdb->posts}" ); // phpcs:ignore
	// 2. The importer creates the ready entries and the testimonials (as drafts).
	$ready  = array();
	foreach ( $manifest as $e ) {
		if ( 'ready' === $e['status'] ) {
			$ready[] = $e['slug'];
		}
	}
	$imp  = cw_importer_request( array( '_wpnonce' => wp_create_nonce( 'cw_import' ), 'cw_entries' => $ready ) );
	$tes  = cw_importer_testimonials_request( array( '_wpnonce' => wp_create_nonce( 'cw_import_testimonials' ) ) );
	// 3. Needs-review entries: the file as page content, bypassing the importer's refusal.
	foreach ( $manifest as $e ) {
		if ( 'needs-review' !== $e['status'] ) {
			continue;
		}
		$raw = cw_importer_read_file( (string) $e['file'] );
		if ( is_wp_error( $raw ) ) {
			continue;
		}
		$prepared = cw_importer_prepare_content( trim( (string) $raw ) );
		$id       = wp_insert_post(
			wp_slash(
				array(
					'post_type'    => $e['post_type'],
					'post_status'  => 'publish',
					'post_name'    => $e['slug'],
					'post_title'   => $e['title'],
					'post_content' => $prepared['content'],
				)
			),
			true
		);
		if ( is_wp_error( $id ) || ! $id ) {
			continue;
		}
		if ( '' !== $e['template'] && 'default' !== $e['template'] ) {
			update_post_meta( $id, '_wp_page_template', $e['template'] );
		}
		foreach ( (array) $e['meta'] as $k => $v ) {
			update_post_meta( $id, $k, $v );
		}
	}
	// 4. Publish the importer's drafts and mark everything new.
	$after = $wpdb->get_col( "SELECT ID FROM {$wpdb->posts}" ); // phpcs:ignore
	foreach ( array_diff( $after, $before ) as $id ) {
		$id = (int) $id;
		$p  = get_post( $id );
		if ( $p && 'draft' === $p->post_status && in_array( $p->post_type, array( 'page', 'post', 'cw_testimonial' ), true ) ) {
			wp_update_post( array( 'ID' => $id, 'post_status' => 'publish' ) );
		}
		update_post_meta( $id, '_cw_test_real', '1' );
	}
	update_option( 'cw_test_real', 'on', false );
	$count = function ( array $r ): array {
		$c = array();
		foreach ( (array) ( $r['results'] ?? array() ) as $x ) {
			$c[ $x['outcome'] ] = ( $c[ $x['outcome'] ] ?? 0 ) + 1;
		}
		return $c;
	};
	return array( 'ok' => true, 'state' => 'on', 'changed' => true, 'imported' => $count( $imp ), 'testimonials' => $count( $tes ), 'import_error' => $imp['error'] ?? '' );
}

add_action( 'init', function () {
	if ( ! isset( $_GET['cw_test_real'] ) ) {
		return;
	}
	nocache_headers();
	header( 'Content-Type: application/json' );
	echo wp_json_encode( cw_test_real( 'on' === sanitize_key( wp_unslash( $_GET['cw_test_real'] ) ) ) ); // phpcs:ignore
	exit;
}, 80 );

// ---------------------------------------------------------------------------------------------
// Task 16: real image files for the Lighthouse snapshot (tools/snapshot.mjs, tools/standins.mjs).
// POST /?cw_test_sideload=1&name=2018/12/photo.jpg[&role=hero_1] with the file bytes as the body. Images become Media
// Library attachments (WordPress makes its sizes, the theme's WebP filter applies); other files are only written.
// role hero_N / panel_N sets that front-page photo slot. Everything is marked _cw_test_real and removed by
// /?cw_test_real=off, so no other spec sees it. Used only by the snapshot.
// ---------------------------------------------------------------------------------------------
add_action( 'init', function () {
	if ( ! isset( $_GET['cw_test_sideload'] ) ) {
		return;
	}
	nocache_headers();
	header( 'Content-Type: application/json' );
	$rel = ltrim( (string) wp_unslash( $_GET['name'] ?? '' ), '/' ); // phpcs:ignore
	if ( ! preg_match( '#^\d{4}/\d{2}/[A-Za-z0-9._ -]+\.[a-z0-9]+$#', $rel ) || false !== strpos( $rel, '..' ) ) {
		echo wp_json_encode( array( 'ok' => false, 'error' => 'bad name' ) );
		exit;
	}
	$admins = get_users( array( 'role' => 'administrator', 'number' => 1, 'fields' => 'ID' ) );
	wp_set_current_user( $admins ? (int) $admins[0] : 1 );
	$up   = wp_get_upload_dir();
	$file = $up['basedir'] . '/' . $rel;
	wp_mkdir_p( dirname( $file ) );
	file_put_contents( $file, (string) file_get_contents( 'php://input' ) ); // phpcs:ignore
	$type = wp_check_filetype( basename( $file ) );
	if ( ! empty( $_GET['plain'] ) || 0 !== strpos( (string) $type['type'], 'image/' ) ) { // phpcs:ignore
		$files   = (array) get_option( 'cw_test_real_files', array() );
		$files[] = $rel;
		update_option( 'cw_test_real_files', array_values( array_unique( $files ) ), false );
		echo wp_json_encode( array( 'ok' => true, 'file' => $rel ) );
		exit;
	}
	$id = wp_insert_attachment(
		array(
			'post_mime_type' => $type['type'],
			'post_title'     => preg_replace( '/\.[^.]+$/', '', basename( $rel ) ),
			'post_status'    => 'inherit',
			'guid'           => $up['baseurl'] . '/' . $rel,
		),
		$file
	);
	if ( is_wp_error( $id ) || ! $id ) {
		echo wp_json_encode( array( 'ok' => false, 'error' => 'attachment failed' ) );
		exit;
	}
	require_once ABSPATH . 'wp-admin/includes/image.php';
	wp_update_attachment_metadata( $id, wp_generate_attachment_metadata( $id, $file ) );
	update_post_meta( $id, '_cw_test_real', '1' );
	$role = sanitize_key( wp_unslash( $_GET['role'] ?? '' ) ); // phpcs:ignore
	if ( preg_match( '/^(hero|panel)_([1-4])$/', $role, $m ) ) {
		set_theme_mod( "cw_{$m[1]}_image_{$m[2]}", (int) $id );
	}
	$meta = wp_get_attachment_metadata( $id );
	echo wp_json_encode( array( 'ok' => true, 'id' => (int) $id, 'sizes' => array_keys( (array) ( $meta['sizes'] ?? array() ) ), 'webp' => wp_image_editor_supports( array( 'mime_type' => 'image/webp' ) ) ) );
	exit;
}, 80 );

// ---------------------------------------------------------------------------------------------
// Review mode (tools/review.mjs only): /?cw_test_review=on|off. While it and the real-content set are both on,
// workshop lists (home, calendar) and the testimonials show only the real content, not the test fixtures.
// No spec turns it on.
// ---------------------------------------------------------------------------------------------
add_action( 'init', function () {
	if ( ! isset( $_GET['cw_test_review'] ) ) {
		return;
	}
	$on = 'on' === sanitize_key( wp_unslash( $_GET['cw_test_review'] ) );
	update_option( 'cw_test_review', $on ? 'on' : 'off', false );
	nocache_headers();
	header( 'Content-Type: application/json' );
	echo wp_json_encode( array( 'ok' => true, 'state' => $on ? 'on' : 'off' ) );
	exit;
}, 80 );
add_action( 'pre_get_posts', function ( $q ) {
	if ( 'on' !== get_option( 'cw_test_review', 'off' ) || 'on' !== get_option( 'cw_test_real', 'off' ) ) {
		return;
	}
	$mq = $q->get( 'meta_query' );
	$mq = is_array( $mq ) ? $mq : array();
	if ( 'cw_testimonial' === $q->get( 'post_type' ) ) {
		$mq[] = array( 'key' => '_cw_test_real', 'compare' => 'EXISTS' );
		$q->set( 'meta_query', $mq );
		return;
	}
	foreach ( $mq as $c ) {
		if ( is_array( $c ) && '_wp_page_template' === ( $c['key'] ?? '' ) && 'templates/workshop.php' === ( $c['value'] ?? '' ) ) {
			$mq[] = array( 'key' => '_cw_test_real', 'compare' => 'EXISTS' );
			$q->set( 'meta_query', $mq );
			return;
		}
	}
} );
