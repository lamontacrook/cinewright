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
 * Keeps digits and the first decimal point: "6,280 USD" becomes "6280".
 *
 * @param mixed $value Raw value.
 */
function cw_sanitize_price( $value ): string {
	$value = is_scalar( $value ) ? preg_replace( '/[^0-9.]/', '', (string) $value ) : '';
	$parts = explode( '.', $value, 2 );
	$value = isset( $parts[1] ) ? $parts[0] . '.' . preg_replace( '/\./', '', $parts[1] ) : $parts[0];
	return ( '' === $value || '.' === $value || ! preg_match( '/\d/', $value ) ) ? '' : $value;
}

/**
 * A three-letter currency code, default USD.
 *
 * @param mixed $value Raw value.
 */
function cw_sanitize_currency( $value ): string {
	$value = is_scalar( $value ) ? strtoupper( preg_replace( '/[^A-Za-z]/', '', (string) $value ) ) : '';
	return 3 === strlen( $value ) ? $value : 'USD';
}

/**
 * A positive whole number as a string, or an empty string.
 *
 * @param mixed $value Raw value.
 */
function cw_sanitize_capacity( $value ): string {
	$n = is_scalar( $value ) ? absint( $value ) : 0;
	return $n > 0 ? (string) $n : '';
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
		'_cw_currency'   => array( 'cw_sanitize_currency', 'string', 'USD' ),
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
	$last  = '' !== $end ? $end : $start;
	return '' !== $last && $last < wp_date( 'Y-m-d' );
}

/**
 * The stored facts. Each value is a string, or null when empty. `status` is the derived
 * status (see cw_workshop_is_past()); `currency` falls back to USD only because it is a
 * unit, never a fact.
 *
 * @param int $post_id Page ID.
 * @return array<string,?string>
 */
function cw_workshop_facts( int $post_id ): array {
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
		'currency' => $get( '_cw_currency' ) ?? 'USD',
		'capacity' => $get( '_cw_capacity' ),
		'status'   => cw_workshop_is_past( $post_id ) ? 'past' : 'upcoming',
		'summary'  => $get( '_cw_summary' ),
	);
}

/**
 * Workshop pages, ordered by start date with undated ones last.
 *
 * @param string $status `upcoming`, `past` or `any`.
 * @return WP_Post[]
 */
function cw_get_workshops( string $status = 'upcoming' ): array {
	$posts = get_posts(
		array(
			'post_type'        => 'page',
			'post_status'      => 'publish',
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
	return array_column( $rows, 2 );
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
		'<span class="ph" data-placeholder="true" data-placeholder-type="%s" data-placeholder-source="%s"><span class="ph__eyebrow">PLACEHOLDER</span><span class="ph__shape">%s</span></span>',
		esc_attr( $type ),
		esc_attr( $label ),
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
 * The dates as text: the site's date format, with the month printed once for a range
 * inside one month ("May 10–17, 2099") and the year once for a range inside one year.
 *
 * @param ?string $start Start date, Y-m-d.
 * @param ?string $end   End date, Y-m-d.
 */
function cw_format_date_range( ?string $start, ?string $end ): ?string {
	$start = null === $start ? '' : cw_sanitize_date( $start );
	$end   = null === $end ? '' : cw_sanitize_date( $end );
	$full  = (string) get_option( 'date_format', 'F j, Y' );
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
	if ( substr( $start, 0, 7 ) === substr( $end, 0, 7 ) ) {
		return cw_format_date( $start, 'F j' ) . $dash . cw_format_date( $end, 'j, Y' );
	}
	if ( substr( $start, 0, 4 ) === substr( $end, 0, 4 ) ) {
		return cw_format_date( $start, 'F j' ) . ' ' . $dash . ' ' . cw_format_date( $end, $full );
	}
	return cw_format_date( $start, $full ) . ' ' . $dash . ' ' . cw_format_date( $end, $full );
}

/**
 * Formats a price with its currency: "$6,280 USD", or "6,280 EUR" for other currencies.
 *
 * @param ?string $price    Digits and an optional decimal point.
 * @param ?string $currency ISO 4217 code.
 */
function cw_format_price( ?string $price, ?string $currency ): ?string {
	if ( null === $price || '' === $price ) {
		return null;
	}
	$currency = ( null === $currency || '' === $currency ) ? 'USD' : $currency;
	$decimals = false === strpos( $price, '.' ) ? 0 : 2;
	$number   = number_format_i18n( (float) $price, $decimals );
	return ( 'USD' === $currency ? '$' : '' ) . $number . ' ' . $currency;
}

/**
 * Group size as captured: "Max 8 students".
 *
 * @param ?string $capacity Whole number.
 */
function cw_format_capacity( ?string $capacity ): ?string {
	if ( null === $capacity || '' === $capacity ) {
		return null;
	}
	return 'Max ' . $capacity . ( '1' === $capacity ? ' student' : ' students' );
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
		array( '_cw_currency', __( 'Currency (ISO code)', 'cinewright' ), 'text' ),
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
	foreach ( array_keys( cw_workshop_meta_defs() ) as $key ) {
		if ( ! isset( $_POST[ $key ] ) ) {
			continue;
		}
		$raw = sanitize_text_field( wp_unslash( $_POST[ $key ] ) );
		update_post_meta( $post_id, $key, $raw );
		if ( '' === get_post_meta( $post_id, $key, true ) ) {
			delete_post_meta( $post_id, $key );
		}
	}
}
