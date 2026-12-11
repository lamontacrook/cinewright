<?php
/**
 * Front page data: the default copy (captured wording), theme-mod readers for the hero, panels
 * and stats, and the CSS the front page loads.
 *
 * Every default string below is the wording captured from the live home page on 2026-12-10
 * (stardust/current/pages/index.json). Nothing here is new marketing copy.
 *
 * @package cinewright
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * A site path as a root-relative link that respects a subdirectory install: `/calendar/` becomes
 * `/calendar/` (or `/site/calendar/` when WordPress lives in /site/).
 *
 * @param string $path Path starting with a slash.
 */
function cw_home_path( string $path ): string {
	return wp_make_link_relative( home_url( $path ) );
}

/**
 * Default value for each front-page theme mod. `cw_stats` is JSON.
 *
 * @return array<string, string>
 */
function cw_home_defaults(): array {
	return array(
		'cw_hero_title'      => 'Documentary Travel Workshops',
		'cw_hero_standfirst' => 'Become a Cinewright! Learn to shoot, edit and tell a story in an exotic location or on-line with MAINE MEDIA WORKSHOPS +College',
		'cw_hero_link_label' => 'Upcoming 2027 Workshops',
		'cw_panel_1_title'   => 'What is a Cinewright?',
		'cw_panel_1_text'    => "From first shot to final edit you'll have hands on experience creating a documentary...",
		'cw_panel_1_url'     => cw_home_path( '/what-is-a-cinewright-2/' ),
		'cw_panel_2_title'   => 'Who am I?',
		'cw_panel_2_text'    => 'Tom Donohue, EMMY-nominated National Geographic filmmaker and Maine Media Workshops faculty member leads small group expeditions to explore and document life in culturally rich settings.',
		'cw_panel_2_url'     => cw_home_path( '/who-we-are-4/' ),
		'cw_panel_3_title'   => 'Why a Workshop?',
		'cw_panel_3_text'    => 'The ultimate immersive educational experience.',
		'cw_panel_3_url'     => cw_home_path( '/why-a-workshop/' ),
		'cw_workshops_title' => 'Upcoming 2027 Workshops',
		'cw_workshops_intro' => 'Experiential learning in South America, Maine and virtually on-line.',
		'cw_proof_title'     => 'Testimonials from our students',
		'cw_stats_title'     => "Tom's workshops since 2002",
		'cw_stats'           => '[{"value":"30+","label":"Workshop"},{"value":"200+","label":"Students"},{"value":"6","label":"Countries"}]',
		'cw_closing_title'   => 'Join me for Crafting Your Story.',
		'cw_closing_lede'    => 'Make the film only you can make.',
	);
}

/**
 * Front-page text for a theme mod. The keys listed in $may_be_empty can be saved empty to hide
 * that text; every other empty value falls back to the captured default.
 *
 * @param string $key Theme mod name from cw_home_defaults().
 */
function cw_home_text( string $key ): string {
	$defaults = cw_home_defaults();
	$hideable = array( 'cw_hero_standfirst', 'cw_hero_link_label', 'cw_workshops_intro', 'cw_stats_title', 'cw_closing_lede', 'cw_panel_1_text', 'cw_panel_2_text', 'cw_panel_3_text' );
	return trim( cw_mod( $key, $defaults[ $key ] ?? '', in_array( $key, $hideable, true ) ) );
}

/**
 * Sanitizes a list of Media Library ids: positive whole numbers, no repeats, at most $max.
 *
 * @param mixed $value Raw value (comma separated).
 * @param int   $max   Most ids to keep.
 * @return string Comma separated ids.
 */
function cw_sanitize_image_ids( $value, int $max ): string {
	if ( ! is_scalar( $value ) ) {
		return '';
	}
	$ids = array();
	foreach ( preg_split( '/[\s,]+/', trim( (string) $value ) ) as $part ) {
		if ( preg_match( '/^\d{1,9}$/', $part ) && (int) $part > 0 ) {
			$ids[ (int) $part ] = (int) $part;
		}
	}
	return implode( ',', array_slice( array_values( $ids ), 0, $max ) );
}

/**
 * Sanitize callback for `cw_hero_images`: up to four ids. (Customizer callbacks receive the setting as a second argument.)
 *
 * @param mixed $value Raw value.
 */
function cw_sanitize_hero_images( $value ): string {
	return cw_sanitize_image_ids( $value, 4 );
}

/**
 * Sanitize callback for `cw_panel_images`: up to three ids.
 *
 * @param mixed $value Raw value.
 */
function cw_sanitize_panel_images( $value ): string {
	return cw_sanitize_image_ids( $value, 3 );
}

/**
 * Sanitize callback for a front-page link: a site path or an http(s) URL.
 *
 * @param mixed $value Raw value.
 */
function cw_sanitize_link( $value ): string {
	return esc_url_raw( trim( (string) ( is_scalar( $value ) ? $value : '' ) ), array( 'http', 'https' ) );
}

/**
 * Media Library images chosen for a row of slots, keyed by slot number (1-based), skipping anything
 * that is missing or not an image. Slots are the theme mods `{$prefix}_1` ... `{$prefix}_{$max}`
 * (Customizer media controls, attachment ids). When no slot is set, the older comma-separated
 * `$legacy_key` mod is read instead.
 *
 * @param string $prefix     Slot theme mod prefix, such as `cw_hero_image`.
 * @param int    $max        Number of slots.
 * @param string $legacy_key Older comma-separated theme mod.
 * @return array<int, int> Slot number => attachment id.
 */
function cw_home_images( string $prefix, int $max, string $legacy_key ): array {
	$ids = array();
	for ( $i = 1; $i <= $max; $i++ ) {
		$id = absint( get_theme_mod( "{$prefix}_{$i}", 0 ) );
		if ( $id > 0 ) {
			$ids[ $i ] = $id;
		}
	}
	if ( ! $ids ) {
		foreach ( array_values( array_filter( array_map( 'intval', explode( ',', cw_sanitize_image_ids( get_theme_mod( $legacy_key, '' ), $max ) ) ) ) ) as $n => $id ) {
			$ids[ $n + 1 ] = $id;
		}
	}
	return array_filter(
		$ids,
		static function ( $id ) {
			return wp_attachment_is_image( $id );
		}
	);
}

/**
 * The hero photographs: up to four attachment ids in slot order. With none, the hero is type only.
 *
 * @return int[]
 */
function cw_hero_images(): array {
	return array_values( cw_home_images( 'cw_hero_image', 4, 'cw_hero_images' ) );
}

/**
 * Turns the stats JSON into a clean list. Each item keeps a plain-text `value` and `label`; items
 * without a value are dropped; at most six remain.
 *
 * @param string $json JSON text.
 * @return array<int, array{value: string, label: string}>|null Null when the text is not a JSON list of items; an empty list gives an empty array.
 */
function cw_decode_stats( string $json ): ?array {
	$data = json_decode( $json, true );
	// Not JSON, or JSON that is not a list (a number, a string, an object): not usable.
	if ( ! is_array( $data ) || ( $data && array_keys( $data ) !== range( 0, count( $data ) - 1 ) ) ) {
		return null;
	}
	$out = array();
	foreach ( $data as $item ) {
		if ( ! is_array( $item ) ) {
			continue;
		}
		$value = isset( $item['value'] ) && is_scalar( $item['value'] ) ? sanitize_text_field( (string) $item['value'] ) : '';
		$label = isset( $item['label'] ) && is_scalar( $item['label'] ) ? sanitize_text_field( (string) $item['label'] ) : '';
		if ( '' === $value ) {
			continue;
		}
		$out[] = array(
			'value' => $value,
			'label' => $label,
		);
		if ( count( $out ) >= 6 ) {
			break;
		}
	}
	// A list with no usable item is a mistake, not a request to hide the section; an empty list hides it.
	return ( $data && ! $out ) ? null : $out;
}

/**
 * Sanitize callback for `cw_stats`. Empty stays empty (the section is hidden); text that is not a
 * JSON list becomes the default.
 *
 * @param mixed $value Raw value.
 */
function cw_sanitize_stats( $value ): string {
	$raw = is_scalar( $value ) ? trim( (string) $value ) : '';
	if ( '' === $raw ) {
		return '';
	}
	$items = cw_decode_stats( $raw );
	return null === $items ? cw_home_defaults()['cw_stats'] : (string) wp_json_encode( $items );
}

/**
 * The counters for the stats section. An empty value (or an empty list) gives none, which omits the
 * section; invalid JSON gives the three captured counters.
 *
 * @return array<int, array{value: string, label: string}>
 */
function cw_stats(): array {
	$defaults = cw_home_defaults()['cw_stats'];
	$raw      = get_theme_mod( 'cw_stats', $defaults );
	$raw      = is_scalar( $raw ) ? trim( (string) $raw ) : $defaults;
	if ( '' === $raw ) {
		return array();
	}
	$items = cw_decode_stats( $raw );
	return null === $items ? (array) cw_decode_stats( $defaults ) : $items;
}

/**
 * The front page's own CSS: home, plus workshop when upcoming workshops are listed and video
 * when a testimonial has a video. It does not load content CSS: the front page prints no
 * page content.
 *
 * @param string[] $files Files chosen by cw_css_for_request().
 * @return string[]
 */
function cw_home_css( $files ): array {
	$files = (array) $files;
	if ( ! is_front_page() ) {
		return $files;
	}
	$files   = array_diff( $files, array( 'content', 'cards', 'workshop', 'video' ) );
	$files[] = 'home';
	if ( cw_home_workshops()['posts'] ) {
		$files[] = 'workshop';
	}
	if ( cw_testimonial_videos() ) {
		$files[] = 'video';
	}
	return $files;
}
add_filter( 'cw_css_for_request', 'cw_home_css' );

/**
 * Whether the hero shows a photograph, so the header logo should not compete for fetch priority.
 */
function cw_logo_is_priority(): bool {
	return ! ( ( is_front_page() && cw_hero_images() ) || ( is_singular() && has_post_thumbnail() ) );
}

/**
 * Prints the notice for the page set as the front page: its own content is not shown. Prints nothing
 * for any other page. Links to the Customizer only for users who can customize.
 *
 * @param int $post_id Page being edited.
 */
function cw_front_page_notice( int $post_id ): void {
	if ( 'page' !== get_option( 'show_on_front' ) || $post_id <= 0 || (int) get_option( 'page_on_front' ) !== $post_id ) {
		return;
	}
	$text = esc_html__( 'The text on this page is not shown on the front page. The front page is built from the Customizer, the workshop pages and the testimonials.', 'cinewright' );
	$links = array();
	if ( current_user_can( 'customize' ) ) {
		$url     = add_query_arg( array( 'autofocus' => array( 'section' => 'cw_home' ) ), admin_url( 'customize.php' ) );
		$links[] = '<a href="' . esc_url( $url ) . '">' . esc_html__( 'Edit the text and photos under Appearance > Customize > Front page', 'cinewright' ) . '</a>';
	}
	if ( current_user_can( 'edit_posts' ) ) {
		$links[] = '<a href="' . esc_url( admin_url( 'edit.php?post_type=cw_testimonial' ) ) . '">' . esc_html__( 'Edit the testimonials', 'cinewright' ) . '</a>';
	}
	echo '<div class="notice notice-info inline cw-front-notice"><p>' . $text . ( $links ? ' ' . implode( ' &middot; ', $links ) : '' ) . '</p></div>'; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- escaped above.
}

// Classic editor: under the title.
add_action(
	'edit_form_after_title',
	static function ( $post ) {
		if ( $post instanceof WP_Post && 'page' === $post->post_type ) {
			cw_front_page_notice( (int) $post->ID );
		}
	}
);

// Block editor does not run edit_form_after_title; use the admin notice area there.
add_action(
	'admin_notices',
	static function () {
		$screen = function_exists( 'get_current_screen' ) ? get_current_screen() : null;
		if ( $screen && 'post' === $screen->base && 'page' === $screen->post_type && method_exists( $screen, 'is_block_editor' ) && $screen->is_block_editor() ) {
			cw_front_page_notice( (int) get_the_ID() );
		}
	}
);

/**
 * The front page's workshop list. The upcoming workshops when there are any; otherwise the most recent
 * past ones (latest start date first, undated last), at most five, shown without dates (`recent` true).
 *
 * @return array{posts: WP_Post[], recent: bool}
 */
function cw_home_workshops(): array {
	$upcoming = cw_get_workshops( 'upcoming' );
	if ( $upcoming ) {
		return array(
			'posts'  => $upcoming,
			'recent' => false,
		);
	}
	$past = cw_get_workshops( 'past' );
	$keys = array();
	foreach ( $past as $i => $post ) {
		$start      = cw_sanitize_date( get_post_meta( $post->ID, '_cw_start_date', true ) );
		$keys[ $i ] = array( '' === $start ? 0 : 1, $start, -$i );
	}
	uksort(
		$past,
		static function ( $a, $b ) use ( $keys ) {
			return $keys[ $b ] <=> $keys[ $a ];
		}
	);
	return array(
		'posts'  => array_slice( array_values( $past ), 0, 5 ),
		'recent' => true,
	);
}
