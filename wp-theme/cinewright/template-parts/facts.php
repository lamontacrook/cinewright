<?php
/**
 * Workshop facts: Dates, Place, Price, Group size. Empty facts show placeholders.
 * Args: post_id (int, default current post), compact (bool).
 *
 * @package cinewright
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}
$cw_args    = isset( $args ) && is_array( $args ) ? $args : array();
$cw_post_id = isset( $cw_args['post_id'] ) ? (int) $cw_args['post_id'] : (int) get_the_ID();
if ( post_password_required( $cw_post_id ) ) {
	return;
}
cw_require_css( 'workshop', 'template-parts/facts' );
$cw_facts   = cw_workshop_facts( $cw_post_id );
$cw_class   = ! empty( $cw_args['compact'] ) ? 'facts facts--compact' : 'facts';
$cw_rows    = array(
	array( __( 'Dates', 'cinewright' ), cw_format_date_range( $cw_facts['start'], $cw_facts['end'] ), 'date' ),
	array( __( 'Place', 'cinewright' ), $cw_facts['place'], 'place' ),
	array( __( 'Price', 'cinewright' ), cw_format_price( $cw_facts['price'], $cw_facts['currency'] ), 'price' ),
	array( __( 'Group size', 'cinewright' ), cw_format_capacity( $cw_facts['capacity'] ), 'capacity' ),
);
?>
<dl class="<?php echo esc_attr( $cw_class ); ?>" data-section="facts">
	<?php foreach ( $cw_rows as $cw_row ) : ?>
		<div><dt><?php echo esc_html( $cw_row[0] ); ?></dt><dd><?php echo cw_fact( $cw_row[1], $cw_row[0], $cw_row[2] ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?></dd></div>
	<?php endforeach; ?>
</dl>
