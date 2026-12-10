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
		'cw_panel_1_url'     => '/what-is-a-cinewright-2/',
		'cw_panel_2_title'   => 'Who am I?',
		'cw_panel_2_text'    => 'Tom Donohue, EMMY-nominated National Geographic filmmaker and Maine Media Workshops faculty member leads small group expeditions to explore and document life in culturally rich settings.',
		'cw_panel_2_url'     => '/who-we-are-4/',
		'cw_panel_3_title'   => 'Why a Workshop?',
		'cw_panel_3_text'    => 'The ultimate immersive educational experience.',
		'cw_panel_3_url'     => '/why-a-workshop/',
		'cw_workshops_title' => 'Upcoming 2027 Workshops',
		'cw_workshops_intro' => 'Experiential learning in South America, Maine and virtually on-line.',
		'cw_proof_title'     => 'Testimonials from our students',
		'cw_stats_title'     => "Tom's workshops since 2002",
		'cw_stats'           => '[{"value":"30+","label":"Workshop"},{"value":"200+","label":"Students"},{"value":"6","label":"Countries"}]',
		'cw_closing_title'   => 'Join me for Crafting Your Story.',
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
	$hideable = array( 'cw_hero_standfirst', 'cw_hero_link_label', 'cw_workshops_intro', 'cw_stats_title', 'cw_panel_1_text', 'cw_panel_2_text', 'cw_panel_3_text' );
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
 * Media Library images saved in a theme mod, in order, skipping anything that is not an image.
 *
 * @param string $key Theme mod name.
 * @param int    $max Most ids to return.
 * @return int[]
 */
function cw_home_images( string $key, int $max ): array {
	$ids = array();
	foreach ( explode( ',', cw_sanitize_image_ids( get_theme_mod( $key, '' ), $max ) ) as $id ) {
		if ( (int) $id > 0 && wp_attachment_is_image( (int) $id ) ) {
			$ids[] = (int) $id;
		}
	}
	return $ids;
}

/**
 * The hero photographs: up to four attachment ids. With none, the hero is type only.
 *
 * @return int[]
 */
function cw_hero_images(): array {
	return cw_home_images( 'cw_hero_images', 4 );
}

/**
 * Turns the stats JSON into a clean list. Each item keeps a plain-text `value` and `label`; items
 * without a value are dropped; at most six remain.
 *
 * @param string $json JSON text.
 * @return array<int, array{value: string, label: string}>|null Null when the text is not a JSON list.
 */
function cw_decode_stats( string $json ): ?array {
	$data = json_decode( $json, true );
	if ( ! is_array( $data ) ) {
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
	return $out;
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
	if ( cw_get_workshops( 'upcoming' ) ) {
		$files[] = 'workshop';
	}
	if ( cw_testimonial_videos() ) {
		$files[] = 'video';
	}
	return $files;
}
add_filter( 'cw_css_for_request', 'cw_home_css' );
