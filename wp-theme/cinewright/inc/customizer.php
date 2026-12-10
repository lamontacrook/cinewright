<?php
/**
 * Customizer: call to action and organisation facts.
 *
 * @package cinewright
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * URL schemes allowed in call-to-action links.
 *
 * @return string[]
 */
function cw_cta_protocols(): array {
	return array( 'sms', 'tel', 'mailto', 'http', 'https' );
}

/**
 * Sanitize callback for call-to-action URLs.
 *
 * @param mixed $url Raw value.
 */
function cw_sanitize_cta_url( $url ): string {
	return esc_url_raw( trim( (string) $url ), cw_cta_protocols() );
}

/**
 * Sanitize callback for the sms number: digits and a leading plus only.
 *
 * @param mixed $value Raw value.
 */
function cw_sanitize_phone( $value ): string {
	return preg_replace( '/(?!^\+)[^0-9]/', '', trim( (string) $value ) );
}

/**
 * Reads a text theme mod, falling back to the default when it is empty.
 *
 * @param string $key     Theme mod name.
 * @param string $default Default value.
 * @param bool   $allow_empty When true, a saved empty value stays empty ("hide this").
 */
function cw_mod( string $key, string $default, bool $allow_empty = false ): string {
	$value = get_theme_mod( $key, $default );
	if ( ! is_scalar( $value ) ) {
		return $default;
	}
	$value = (string) $value;
	return ( $allow_empty || '' !== trim( $value ) ) ? $value : $default;
}

/**
 * Cleans a call-to-action URL for output; falls back to the default when nothing safe is left.
 *
 * @param string $key     Theme mod name.
 * @param string $default Default URL.
 */
function cw_cta_url( string $key, string $default ): string {
	$url = esc_url_raw( trim( cw_mod( $key, $default ) ), cw_cta_protocols() );
	return '' !== $url ? $url : $default;
}

/**
 * Primary call to action. On 2026-12-10 the owner changed the live label to "Text Me".
 *
 * @return array{label: string, url: string}
 */
function cw_primary_cta(): array {
	return array(
		'label' => cw_mod( 'cw_cta_label', 'Text Me' ),
		'url'   => cw_cta_url( 'cw_cta_url', 'sms:+12022463321' ),
	);
}

/**
 * Secondary call to action. Desktop browsers cannot open sms: links, so this one
 * becomes the button on devices without touch.
 *
 * @return array{label: string, url: string}
 */
function cw_secondary_cta(): array {
	return array(
		'label' => cw_mod( 'cw_cta2_label', 'Contact' ),
		'url'   => cw_cta_url( 'cw_cta2_url', home_url( '/contact/' ) ),
	);
}

/**
 * Organisation facts. Instagram and Facebook can be cleared (an empty value hides the link). Defaults are the values captured in stardust/current/pages/index.json.
 * The person's name and page can be cleared; the founding year is empty until the owner sets it (the capture only says "Tom's workshops since 2002"). `sms` is the bare number, not a URI.
 *
 * @return array{name: string, founder: string, founder_url: string, founding_year: int, founder_is_founder: bool, sms: string, instagram: string, facebook: string}
 */
function cw_org(): array {
	return array(
		'name'          => cw_mod( 'cw_org_name', 'Cinewright' ),
		'founder'       => cw_mod( 'cw_org_founder', 'Tom Donohue', true ),
		'founder_url'   => cw_mod( 'cw_org_founder_url', 'https://www.mainemedia.edu/faculty/list/tom-donohue/', true ),
		'founding_year' => (int) cw_mod( 'cw_org_founding_year', '', true ),
		'founder_is_founder' => (bool) get_theme_mod( 'cw_org_founder_is_founder', false ),
		'sms'           => cw_mod( 'cw_org_sms', '+12022463321' ),
		'instagram'     => cw_mod( 'cw_org_instagram', 'https://www.instagram.com/cinewright/', true ),
		'facebook'      => cw_mod( 'cw_org_facebook', 'https://www.facebook.com/cinewrightworkshops', true ),
	);
}

add_action( 'customize_register', 'cw_customize_register' );

/**
 * Registers the call-to-action and organisation sections.
 *
 * @param WP_Customize_Manager $wp_customize Customizer manager.
 */
function cw_customize_register( WP_Customize_Manager $wp_customize ): void {
	$wp_customize->add_section(
		'cw_cta',
		array(
			'title'       => __( 'Call to action', 'cinewright' ),
			'description' => __( 'Phones show the first link as the button. Computers show the second link as the button, because text-message links do nothing there.', 'cinewright' ),
			'priority'    => 30,
		)
	);
	$wp_customize->add_section(
		'cw_org',
		array(
			'title'    => __( 'Organisation', 'cinewright' ),
			'priority' => 31,
		)
	);

	// key => [ section, label, default, sanitize callback, control type ].
	$settings = array(
		'cw_cta_label'         => array( 'cw_cta', __( 'First label', 'cinewright' ), 'Text Me', 'sanitize_text_field', 'text' ),
		'cw_cta_url'           => array( 'cw_cta', __( 'First link', 'cinewright' ), 'sms:+12022463321', 'cw_sanitize_cta_url', 'text' ),
		'cw_cta2_label'        => array( 'cw_cta', __( 'Second label', 'cinewright' ), 'Contact', 'sanitize_text_field', 'text' ),
		'cw_cta2_url'          => array( 'cw_cta', __( 'Second link', 'cinewright' ), home_url( '/contact/' ), 'cw_sanitize_cta_url', 'text' ),
		'cw_org_name'          => array( 'cw_org', __( 'Name', 'cinewright' ), 'Cinewright', 'sanitize_text_field', 'text' ),
		'cw_org_founder'       => array( 'cw_org', __( 'Person who leads the workshops', 'cinewright' ), 'Tom Donohue', 'sanitize_text_field', 'text' ),
		'cw_org_founder_url'   => array( 'cw_org', __( 'Their page', 'cinewright' ), 'https://www.mainemedia.edu/faculty/list/tom-donohue/', 'esc_url_raw', 'url' ),
		'cw_org_founding_year' => array( 'cw_org', __( 'Founding year (leave empty if unknown)', 'cinewright' ), '', 'absint', 'number' ),
		'cw_org_sms'           => array( 'cw_org', __( 'Text message number', 'cinewright' ), '+12022463321', 'cw_sanitize_phone', 'text' ),
		'cw_org_instagram'     => array( 'cw_org', __( 'Instagram', 'cinewright' ), 'https://www.instagram.com/cinewright/', 'esc_url_raw', 'url' ),
		'cw_org_facebook'      => array( 'cw_org', __( 'Facebook', 'cinewright' ), 'https://www.facebook.com/cinewrightworkshops', 'esc_url_raw', 'url' ),
	);
	foreach ( $settings as $key => $def ) {
		$wp_customize->add_setting(
			$key,
			array(
				'default'           => $def[2],
				'sanitize_callback' => $def[3],
				'transport'         => 'refresh',
			)
		);
		$wp_customize->add_control(
			$key,
			array(
				'section' => $def[0],
				'label'   => $def[1],
				'type'    => $def[4],
			)
		);
	}
	$wp_customize->add_setting(
		'cw_org_founder_is_founder',
		array(
			'default'           => false,
			'sanitize_callback' => 'rest_sanitize_boolean',
			'transport'         => 'refresh',
		)
	);
	$wp_customize->add_control(
		'cw_org_founder_is_founder',
		array(
			'section' => 'cw_org',
			'label'   => __( 'This person founded the organisation', 'cinewright' ),
			'type'    => 'checkbox',
		)
	);
}

add_action( 'customize_register', 'cw_customize_register_home' );

/**
 * Registers the front-page section: photos, headline and standfirst, the three panels, section
 * headings, the stats and the closing heading. Defaults are the captured wording (see cw_home_defaults()).
 *
 * @param WP_Customize_Manager $wp_customize Customizer manager.
 */
function cw_customize_register_home( WP_Customize_Manager $wp_customize ): void {
	$wp_customize->add_section(
		'cw_home',
		array(
			'title'       => __( 'Front page', 'cinewright' ),
			'description' => __( 'Choose photos from the Media Library. With no hero photo the hero is type only. Testimonials are under Testimonials in the admin menu.', 'cinewright' ),
			'priority'    => 32,
		)
	);
	$d = cw_home_defaults();

	// Photo slots: one media control each, storing the attachment id.
	$slots = array();
	for ( $i = 1; $i <= 4; $i++ ) {
		/* translators: %d: photo number. */
		$slots[ 'cw_hero_image_' . $i ] = sprintf( __( 'Hero photo %d', 'cinewright' ), $i );
	}
	for ( $i = 1; $i <= 3; $i++ ) {
		/* translators: %d: panel number. */
		$slots[ 'cw_panel_image_' . $i ] = sprintf( __( 'Panel %d photo', 'cinewright' ), $i );
	}
	foreach ( $slots as $key => $label ) {
		$wp_customize->add_setting(
			$key,
			array(
				'default'           => 0,
				'sanitize_callback' => 'absint',
				'transport'         => 'refresh',
			)
		);
		$wp_customize->add_control(
			new WP_Customize_Media_Control(
				$wp_customize,
				$key,
				array(
					'section'   => 'cw_home',
					'label'     => $label,
					'mime_type' => 'image',
				)
			)
		);
	}

	// key => [ label, sanitize callback, control type, description ].
	$settings = array(
		'cw_hero_title'      => array( __( 'Hero headline', 'cinewright' ), 'sanitize_text_field', 'text', '' ),
		'cw_hero_standfirst' => array( __( 'Hero standfirst', 'cinewright' ), 'sanitize_textarea_field', 'textarea', '' ),
		'cw_hero_link_label' => array( __( 'Hero link label (goes to the workshops)', 'cinewright' ), 'sanitize_text_field', 'text', '' ),
		'cw_panel_1_title'   => array( __( 'Panel 1 title', 'cinewright' ), 'sanitize_text_field', 'text', '' ),
		'cw_panel_1_text'    => array( __( 'Panel 1 text', 'cinewright' ), 'sanitize_textarea_field', 'textarea', '' ),
		'cw_panel_1_url'     => array( __( 'Panel 1 link', 'cinewright' ), 'cw_sanitize_link', 'text', '' ),
		'cw_panel_2_title'   => array( __( 'Panel 2 title', 'cinewright' ), 'sanitize_text_field', 'text', '' ),
		'cw_panel_2_text'    => array( __( 'Panel 2 text', 'cinewright' ), 'sanitize_textarea_field', 'textarea', '' ),
		'cw_panel_2_url'     => array( __( 'Panel 2 link', 'cinewright' ), 'cw_sanitize_link', 'text', '' ),
		'cw_panel_3_title'   => array( __( 'Panel 3 title', 'cinewright' ), 'sanitize_text_field', 'text', '' ),
		'cw_panel_3_text'    => array( __( 'Panel 3 text', 'cinewright' ), 'sanitize_textarea_field', 'textarea', '' ),
		'cw_panel_3_url'     => array( __( 'Panel 3 link', 'cinewright' ), 'cw_sanitize_link', 'text', '' ),
		'cw_workshops_title' => array( __( 'Workshops heading', 'cinewright' ), 'sanitize_text_field', 'text', '' ),
		'cw_workshops_intro' => array( __( 'Workshops introduction', 'cinewright' ), 'sanitize_text_field', 'text', '' ),
		'cw_proof_title'     => array( __( 'Testimonials heading', 'cinewright' ), 'sanitize_text_field', 'text', '' ),
		'cw_stats_title'     => array( __( 'Stats heading', 'cinewright' ), 'sanitize_text_field', 'text', '' ),
		'cw_stats'           => array( __( 'Stats (JSON)', 'cinewright' ), 'cw_sanitize_stats', 'textarea', __( 'A list of up to six items, each with a value and a label. Empty hides the section.', 'cinewright' ) ),
		'cw_closing_title'   => array( __( 'Closing heading', 'cinewright' ), 'sanitize_text_field', 'text', '' ),
		'cw_closing_lede'    => array( __( 'Closing line under the heading', 'cinewright' ), 'sanitize_text_field', 'text', '' ),
	);
	foreach ( $settings as $key => $def ) {
		$wp_customize->add_setting(
			$key,
			array(
				'default'           => $d[ $key ] ?? '',
				'sanitize_callback' => $def[1],
				'transport'         => 'refresh',
			)
		);
		$wp_customize->add_control(
			$key,
			array(
				'section'     => 'cw_home',
				'label'       => $def[0],
				'type'        => $def[2],
				'description' => $def[3],
			)
		);
	}
}
