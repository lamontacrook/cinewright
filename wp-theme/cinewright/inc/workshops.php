<?php
/**
 * Workshop data model. Workshops are Pages that use the template
 * `templates/workshop.php`; their facts are page meta. No fact is ever defaulted or
 * guessed: an empty field shows a placeholder slot.
 *
 * @package cinewright
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

const CW_WORKSHOP_TEMPLATE = 'templates/workshop.php';

/**
 * Keeps a valid Y-m-d date, otherwise an empty string.
 *
 * @param mixed $value Raw value.
 */
function cw_sanitize_date( $value ): string {
	$value = is_scalar( $value ) ? trim( (string) $value ) : '';
	$dt    = DateTimeImmutable::createFromFormat( '!Y-m-d', $value );
	$err   = DateTimeImmutable::getLastErrors();
	if ( ! $dt || ( $err && ( $err['warning_count'] || $err['error_count'] ) ) || $dt->format( 'Y-m-d' ) !== $value ) {
		return '';
	}
	return $value;
}

/**
 * A plain non-negative number once thousands separators, spaces, currency signs and
 * letters ("6,280 USD") are removed. Anything else, and zero, becomes an empty string.
 *
 * @param mixed $value Raw value.
 */
function cw_sanitize_price( $value ): string {
	$value = is_scalar( $value ) ? (string) $value : '';
	// Currency signs and codes may lead or trail the number; thousands separators and spaces go.
	$value = preg_replace( '/^[\s$\x{20AC}\x{00A3}A-Za-z]+|[\s$\x{20AC}\x{00A3}A-Za-z]+$/u', '', $value );
	$value = is_string( $value ) ? preg_replace( '/[\s,]/', '', $value ) : '';
	if ( ! is_string( $value ) || ! preg_match( '/^\d+(\.\d+)?$/', $value ) || (float) $value <= 0 ) {
		return '';
	}
	return $value;
}

/**
 * Currencies the owner can choose: ISO 4217 codes. Filter `cw_currencies` to add or remove codes.
 *
 * @return string[]
 */
function cw_currencies(): array {
	$list = apply_filters( 'cw_currencies', array( 'USD', 'CAD', 'EUR', 'GBP', 'AUD', 'MXN', 'INR', 'ARS', 'JPY', 'NZD', 'CHF' ) );
	$list = array_filter( array_map( 'strtoupper', array_filter( (array) $list, 'is_string' ) ), static function ( $code ) {
		return 1 === preg_match( '/^[A-Z]{3}$/', $code );
	} );
	return array_values( array_unique( $list ) );
}

/**
 * A currency from the list (see cw_currencies()). An empty or unknown value gives an empty string:
 * a currency is never guessed.
 *
 * @param mixed $value Raw value.
 */
function cw_sanitize_currency( $value ): string {
	$value = is_scalar( $value ) ? strtoupper( trim( (string) $value ) ) : '';
	return in_array( $value, cw_currencies(), true ) ? $value : '';
}

/**
 * A positive whole number as a string ("8 students" gives 8). Negative, fractional or
 * zero values become an empty string.
 *
 * @param mixed $value Raw value.
 */
function cw_sanitize_capacity( $value ): string {
	$value = is_scalar( $value ) ? preg_replace( '/[\sA-Za-z]/', '', (string) $value ) : '';
	return ( is_string( $value ) && preg_match( '/^\d+$/', $value ) && (int) $value > 0 ) ? (string) (int) $value : '';
}

/**
 * Either `upcoming` or `past`.
 *
 * @param mixed $value Raw value.
 */
function cw_sanitize_status( $value ): string {
	return 'past' === $value ? 'past' : 'upcoming';
}

/**
 * Plain single-line text.
 *
 * @param mixed $value Raw value.
 */
function cw_sanitize_line( $value ): string {
	return is_scalar( $value ) ? sanitize_text_field( (string) $value ) : '';
}

/**
 * Meta keys and their registration arguments.
 *
 * @return array<string,array<string,mixed>>
 */
function cw_workshop_meta_defs(): array {
	return array(
		'_cw_start_date' => array( 'cw_sanitize_date', 'string', '' ),
		'_cw_end_date'   => array( 'cw_sanitize_date', 'string', '' ),
		'_cw_place'      => array( 'cw_sanitize_line', 'string', '' ),
		'_cw_price'      => array( 'cw_sanitize_price', 'string', '' ),
		'_cw_currency'   => array( 'cw_sanitize_currency', 'string', '' ),
		'_cw_capacity'   => array( 'cw_sanitize_capacity', 'string', '' ),
		'_cw_status'     => array( 'cw_sanitize_status', 'string', 'upcoming' ),
		'_cw_summary'    => array( 'cw_sanitize_line', 'string', '' ),
	);
}

add_action( 'init', 'cw_register_workshop_meta' );

/**
 * Registers the workshop meta on pages, visible to the REST API.
 */
function cw_register_workshop_meta(): void {
	foreach ( cw_workshop_meta_defs() as $key => $def ) {
		register_post_meta(
			'page',
			$key,
			array(
				'type'              => $def[1],
				'single'            => true,
				'default'           => $def[2],
				'show_in_rest'      => true,
				'sanitize_callback' => $def[0],
				'auth_callback'     => static function ( $allowed, $meta_key, $post_id ) {
					return current_user_can( 'edit_post', (int) $post_id );
				},
			)
		);
	}
}

/**
 * Whether the page uses the workshop template.
 *
 * @param int $post_id Page ID.
 */
function cw_is_workshop( int $post_id ): bool {
	return CW_WORKSHOP_TEMPLATE === get_post_meta( $post_id, '_wp_page_template', true );
}

/**
 * A workshop is past when its status is `past`, or when its end date (or, lacking one,
 * its start date) is before today in the site's timezone. Never hard-coded.
 *
 * @param int $post_id Page ID.
 */
function cw_workshop_is_past( int $post_id ): bool {
	if ( 'past' === get_post_meta( $post_id, '_cw_status', true ) ) {
		return true;
	}
	$end   = cw_sanitize_date( get_post_meta( $post_id, '_cw_end_date', true ) );
	$start = cw_sanitize_date( get_post_meta( $post_id, '_cw_start_date', true ) );
	if ( '' !== $start && '' !== $end && $end < $start ) {
		$end = ''; // An end before the start is ignored.
	}
	$last  = '' !== $end ? $end : $start;
	return '' !== $last && $last < wp_date( 'Y-m-d' );
}

/**
 * The stored facts. Each value is a string, or null when empty. `status` is the derived
 * status (see cw_workshop_is_past()). `currency` is null until the owner chooses one: it is never
 * guessed. Password-protected pages give no facts at all.
 *
 * @param int $post_id Page ID.
 * @return array<string,?string>
 */
function cw_workshop_facts( int $post_id ): array {
	if ( post_password_required( $post_id ) ) {
		return array(
			'start'    => null,
			'end'      => null,
			'place'    => null,
			'price'    => null,
			'currency' => null,
			'capacity' => null,
			'status'   => null,
			'summary'  => null,
		);
	}
	$get = static function ( string $key ) use ( $post_id ): ?string {
		$value = get_post_meta( $post_id, $key, true );
		$value = is_scalar( $value ) ? trim( (string) $value ) : '';
		return '' === $value ? null : $value;
	};
	return array(
		'start'    => $get( '_cw_start_date' ),
		'end'      => $get( '_cw_end_date' ),
		'place'    => $get( '_cw_place' ),
		'price'    => $get( '_cw_price' ),
		'currency' => $get( '_cw_currency' ),
		'capacity' => $get( '_cw_capacity' ),
		'status'   => cw_workshop_is_past( $post_id ) ? 'past' : 'upcoming',
		'summary'  => $get( '_cw_summary' ),
	);
}

/**
 * Per-request store for cw_get_workshops(). Read with a status; write with a status and a
 * list; clear with cw_workshops_cache_reset().
 *
 * @param ?string       $status Cache key.
 * @param ?WP_Post[]    $set    List to store.
 * @return ?WP_Post[]
 */
function cw_workshops_cache( ?string $status = null, ?array $set = null ): ?array {
	static $store = array();
	if ( null === $status ) {
		$store = array();
		return null;
	}
	if ( null !== $set ) {
		$store[ $status ] = $set;
	}
	return $store[ $status ] ?? null;
}

/**
 * Clears the workshop list cache.
 */
function cw_workshops_cache_reset(): void {
	cw_workshops_cache( null );
}

add_action( 'clean_post_cache', 'cw_workshops_cache_reset' );
foreach ( array( 'added_post_meta', 'updated_post_meta', 'deleted_post_meta' ) as $cw_hook ) {
	add_action(
		$cw_hook,
		static function ( $meta_id, $post_id, $meta_key ) {
			if ( is_string( $meta_key ) && ( 0 === strpos( $meta_key, '_cw_' ) || '_wp_page_template' === $meta_key ) ) {
				cw_workshops_cache_reset();
			}
		},
		10,
		3
	);
}
unset( $cw_hook );

/**
 * Workshop pages, ordered by start date with undated ones last. Password-protected pages
 * are left out. An unknown status gives an empty array. Cached per status for the request.
 *
 * @param string $status `upcoming`, `past` or `any`.
 * @return WP_Post[]
 */
function cw_get_workshops( string $status = 'upcoming' ): array {
	if ( ! in_array( $status, array( 'upcoming', 'past', 'any' ), true ) ) {
		return array();
	}
	$cached = cw_workshops_cache( $status );
	if ( null !== $cached ) {
		return $cached;
	}
	$posts = get_posts(
		array(
			'post_type'        => 'page',
			'post_status'      => 'publish',
			'has_password'     => false,
			'posts_per_page'   => -1,
			'orderby'          => array(
				'menu_order' => 'ASC',
				'title'      => 'ASC',
			),
			'meta_query'       => array( // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_meta_query
				array(
					'key'   => '_wp_page_template',
					'value' => CW_WORKSHOP_TEMPLATE,
				),
			),
			'suppress_filters' => false,
		)
	);
	$rows  = array();
	foreach ( $posts as $i => $post ) {
		$past = cw_workshop_is_past( $post->ID );
		if ( ( 'upcoming' === $status && $past ) || ( 'past' === $status && ! $past ) ) {
			continue;
		}
		$start  = cw_sanitize_date( get_post_meta( $post->ID, '_cw_start_date', true ) );
		$rows[] = array( '' === $start ? '9999-99-99' : $start, $i, $post );
	}
	usort(
		$rows,
		static function ( $a, $b ) {
			return array( $a[0], $a[1] ) <=> array( $b[0], $b[1] );
		}
	);
	$result = array_column( $rows, 2 );
	cw_workshops_cache( $status, $result );
	return $result;
}

/**
 * One fact for a `<dd>`: the escaped value, or a placeholder slot naming the label.
 *
 * @param ?string $value Value to show, or null/empty when missing.
 * @param string  $label What the fact is.
 * @param string  $type  `date`, `place`, `price`, `capacity`, `copy` or `other`.
 */
function cw_fact( ?string $value, string $label, string $type = 'other' ): string {
	if ( null !== $value && '' !== trim( $value ) ) {
		return esc_html( $value );
	}
	if ( ! in_array( $type, array( 'date', 'place', 'price', 'capacity', 'copy', 'other' ), true ) ) {
		$type = 'other';
	}
	return sprintf(
		'<span class="ph" data-nosnippet data-placeholder="true" data-placeholder-type="%s" data-placeholder-source="%s"><span class="ph__eyebrow">%s</span><span class="ph__shape">%s</span></span>',
		esc_attr( $type ),
		esc_attr( $label ),
		esc_html__( 'PLACEHOLDER', 'cinewright' ),
		esc_html( $label )
	);
}

/**
 * Formats a Y-m-d date through wp_date().
 *
 * @param string $ymd    Date.
 * @param string $format wp_date() format.
 */
function cw_format_date( string $ymd, string $format ): string {
	$dt = new DateTimeImmutable( $ymd . ' 12:00:00', wp_timezone() );
	return wp_date( $format, $dt->getTimestamp() );
}

/**
 * Removes the given format characters, with the separators next to them.
 *
 * @param string $format wp_date() format.
 * @param string $chars  Format characters to remove, such as "Yyo".
 */
function cw_format_without( string $format, string $chars ): string {
	$class = '[' . $chars . ']';
	$out   = preg_replace( '/^' . $class . '[\s,.\/\-]*/', '', $format, 1, $n );
	if ( ! $n ) {
		$out = preg_replace( '/[\s,.\/\-]*(?<!\\\\)' . $class . '/', '', $format, 1 );
	}
	return ( is_string( $out ) && '' !== $out ) ? $out : $format;
}

/**
 * The dates as text, built from the site's date format. Inside one year the year is
 * printed once, at the end; inside one month with a spelled-out month the month is too
 * ("May 10\u{2013}17, 2099" or "10\u{2013}17 May 2099"). An end before the start is ignored.
 *
 * @param ?string $start Start date, Y-m-d.
 * @param ?string $end   End date, Y-m-d.
 */
function cw_format_date_range( ?string $start, ?string $end ): ?string {
	$start = null === $start ? '' : cw_sanitize_date( $start );
	$end   = null === $end ? '' : cw_sanitize_date( $end );
	$full  = (string) get_option( 'date_format', 'F j, Y' );
	if ( '' !== $start && '' !== $end && $end < $start ) {
		$end = '';
	}
	if ( '' === $start && '' === $end ) {
		return null;
	}
	if ( '' === $end || $start === $end ) {
		return cw_format_date( '' === $start ? $end : $start, $full );
	}
	if ( '' === $start ) {
		return cw_format_date( $end, $full );
	}
	$dash = "\u{2013}";
	// Collapse a month or year only for formats made of plain day, month and year characters
	// and separators. Escaped text, weekday names and other characters print in full.
	if ( ! preg_match( '/^[djFMmnYy][djFMmnYy\s,.\/\-]*$/', $full ) || substr( $start, 0, 4 ) !== substr( $end, 0, 4 ) ) {
		return cw_format_date( $start, $full ) . ' ' . $dash . ' ' . cw_format_date( $end, $full );
	}
	$no_year = cw_format_without( $full, 'Yyo' );
	$month_p = strcspn( $full, 'FM' );
	$day_p   = strcspn( $full, 'jd' );
	if ( substr( $start, 0, 7 ) === substr( $end, 0, 7 ) && $month_p < strlen( $full ) && $day_p < strlen( $full ) ) {
		if ( $month_p < $day_p ) {
			return cw_format_date( $start, $no_year ) . $dash . cw_format_date( $end, cw_format_without( $full, 'FM' ) );
		}
		return cw_format_date( $start, cw_format_without( $no_year, 'FM' ) ) . $dash . cw_format_date( $end, $full );
	}
	return cw_format_date( $start, $no_year ) . ' ' . $dash . ' ' . cw_format_date( $end, $full );
}

/**
 * Formats a price with its currency: "$6,280 USD", or "6,280 EUR" for other currencies. With no
 * currency chosen the price is shown as entered ("6,280"): no currency is invented.
 *
 * @param ?string $price    Digits and an optional decimal point.
 * @param ?string $currency ISO 4217 code, or empty when none was chosen.
 */
function cw_format_price( ?string $price, ?string $currency ): ?string {
	if ( null === $price || '' === $price ) {
		return null;
	}
	$decimals = false === strpos( $price, '.' ) ? 0 : 2;
	$number   = number_format_i18n( (float) $price, $decimals );
	if ( null === $currency || '' === $currency ) {
		return $number;
	}
	return ( 'USD' === $currency ? '$' : '' ) . $number . ' ' . $currency;
}

/**
 * Group size as captured: "Max: 8 students".
 *
 * @param ?string $capacity Whole number.
 */
function cw_format_capacity( ?string $capacity ): ?string {
	if ( null === $capacity || '' === $capacity ) {
		return null;
	}
	$n = (int) $capacity;
	/* translators: %s: number of students */
	return sprintf( _n( 'Max: %s student', 'Max: %s students', $n, 'cinewright' ), number_format_i18n( $n ) );
}

add_action( 'add_meta_boxes_page', 'cw_add_workshop_meta_box' );

/**
 * Adds the "Workshop details" box to the page editor.
 */
function cw_add_workshop_meta_box(): void {
	add_meta_box( 'cw_workshop_details', __( 'Workshop details', 'cinewright' ), 'cw_workshop_meta_box', 'page', 'normal', 'default' );
}

/**
 * Prints the meta box fields.
 *
 * @param WP_Post $post Page being edited.
 */
function cw_workshop_meta_box( WP_Post $post ): void {
	wp_nonce_field( 'cw_save_workshop', 'cw_workshop_nonce' );
	$v = static function ( string $key ) use ( $post ): string {
		$value = get_post_meta( $post->ID, $key, true );
		return is_scalar( $value ) ? (string) $value : '';
	};
	echo '<p class="description">' . esc_html__( 'Used when the page template is Workshop. Leave a field empty to show a placeholder on the page.', 'cinewright' ) . '</p>';
	echo '<table class="form-table" role="presentation"><tbody>';
	$rows = array(
		array( '_cw_start_date', __( 'Start date', 'cinewright' ), 'date' ),
		array( '_cw_end_date', __( 'End date', 'cinewright' ), 'date' ),
		array( '_cw_place', __( 'Place', 'cinewright' ), 'text' ),
		array( '_cw_price', __( 'Price (digits only)', 'cinewright' ), 'text' ),
		array( '_cw_capacity', __( 'Group size (maximum)', 'cinewright' ), 'number' ),
	);
	foreach ( $rows as $row ) {
		printf(
			'<tr><th scope="row"><label for="%1$s">%2$s</label></th><td><input type="%3$s" id="%1$s" name="%1$s" value="%4$s" class="regular-text"%5$s></td></tr>',
			esc_attr( $row[0] ),
			esc_html( $row[1] ),
			esc_attr( $row[2] ),
			esc_attr( $v( $row[0] ) ),
			'number' === $row[2] ? ' min="1" step="1"' : ''
		);
	}
	$currency = $v( '_cw_currency' );
	echo '<tr><th scope="row"><label for="_cw_currency">' . esc_html__( 'Currency', 'cinewright' ) . '</label></th><td><select id="_cw_currency" name="_cw_currency">';
	echo '<option value=""' . selected( $currency, '', false ) . '>' . esc_html__( 'Choose a currency', 'cinewright' ) . '</option>';
	foreach ( cw_currencies() as $code ) {
		printf( '<option value="%1$s"%2$s>%1$s</option>', esc_attr( $code ), selected( $currency, $code, false ) );
	}
	echo '</select><p class="description">' . esc_html__( 'Choose one when you enter a price. Without a currency the price shows as entered and is left out of search engine data.', 'cinewright' ) . '</p></td></tr>';
	$status = '' === $v( '_cw_status' ) ? 'upcoming' : $v( '_cw_status' );
	echo '<tr><th scope="row"><label for="_cw_status">' . esc_html__( 'Status', 'cinewright' ) . '</label></th><td><select id="_cw_status" name="_cw_status">';
	foreach ( array(
		'upcoming' => __( 'Upcoming', 'cinewright' ),
		'past'     => __( 'Past', 'cinewright' ),
	) as $value => $label ) {
		printf( '<option value="%s"%s>%s</option>', esc_attr( $value ), selected( $status, $value, false ), esc_html( $label ) );
	}
	echo '</select><p class="description">' . esc_html__( 'A workshop whose dates have passed also shows as past.', 'cinewright' ) . '</p></td></tr>';
	printf(
		'<tr><th scope="row"><label for="_cw_summary">%s</label></th><td><input type="text" id="_cw_summary" name="_cw_summary" value="%s" class="large-text"></td></tr>',
		esc_html__( 'Summary (one sentence)', 'cinewright' ),
		esc_attr( $v( '_cw_summary' ) )
	);
	echo '</tbody></table>';
}

add_action( 'save_post_page', 'cw_save_workshop_meta' );

/**
 * Saves the meta box. Values go through the registered sanitizers; empty values are removed.
 *
 * @param int $post_id Page ID.
 */
function cw_save_workshop_meta( int $post_id ): void {
	if ( ( defined( 'DOING_AUTOSAVE' ) && DOING_AUTOSAVE ) || wp_is_post_revision( $post_id ) ) {
		return;
	}
	$nonce = isset( $_POST['cw_workshop_nonce'] ) ? sanitize_text_field( wp_unslash( $_POST['cw_workshop_nonce'] ) ) : '';
	if ( '' === $nonce || ! wp_verify_nonce( $nonce, 'cw_save_workshop' ) || ! current_user_can( 'edit_post', $post_id ) ) {
		return;
	}
	$defs        = cw_workshop_meta_defs();
	$is_workshop = cw_is_workshop( $post_id );
	$clean       = array();
	foreach ( $defs as $key => $def ) {
		if ( ! isset( $_POST[ $key ] ) ) {
			continue;
		}
		$clean[ $key ] = call_user_func( $def[0], sanitize_text_field( wp_unslash( $_POST[ $key ] ) ) );
	}
	// An end date before the start date is dropped.
	$start = $clean['_cw_start_date'] ?? cw_sanitize_date( get_post_meta( $post_id, '_cw_start_date', true ) );
	if ( isset( $clean['_cw_end_date'] ) && '' !== $start && '' !== $clean['_cw_end_date'] && $clean['_cw_end_date'] < $start ) {
		$clean['_cw_end_date'] = '';
	}
	foreach ( $clean as $key => $value ) {
		// Ordinary pages do not collect workshop meta just for its defaults.
		$is_default = ( $value === $defs[ $key ][2] );
		if ( '' === $value || ( ! $is_workshop && in_array( $key, array( '_cw_status' ), true ) && $is_default ) ) {
			delete_post_meta( $post_id, $key );
			continue;
		}
		update_post_meta( $post_id, $key, $value );
	}
}

/**
 * The card photo for a workshop: its featured image, otherwise the first Media Library image in its content.
 *
 * @param int $post_id Page ID.
 * @return int Attachment ID, or 0.
 */
function cw_workshop_image_id( int $post_id ): int {
	$id = (int) get_post_thumbnail_id( $post_id );
	if ( $id > 0 ) {
		return $id;
	}
	if ( preg_match( '/wp-image-(\d+)/', (string) get_post_field( 'post_content', $post_id ), $m ) ) {
		return (int) $m[1];
	}
	return 0;
}
