<?php
/**
 * Empty state for a list with nothing in it. Args: heading (default "Nothing posted here yet."), text, search (bool: print the search form).
 *
 * @package cinewright
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}
$cw_args    = isset( $args ) && is_array( $args ) ? $args : array();
$cw_heading = isset( $cw_args['heading'] ) && '' !== trim( (string) $cw_args['heading'] ) ? trim( (string) $cw_args['heading'] ) : __( 'Nothing posted here yet.', 'cinewright' );
$cw_text    = isset( $cw_args['text'] ) ? trim( (string) $cw_args['text'] ) : '';
$cw_id      = wp_unique_id( 'empty-title-' );
cw_require_css( 'cards', 'template-parts/empty-state' );
?>
<section data-section="empty-state" data-optional class="empty-state" aria-labelledby="<?php echo esc_attr( $cw_id ); ?>">
	<div class="wrap empty">
		<h2 id="<?php echo esc_attr( $cw_id ); ?>"><?php echo esc_html( $cw_heading ); ?></h2>
		<?php if ( '' !== $cw_text ) : ?>
			<p><?php echo esc_html( $cw_text ); ?></p>
		<?php endif; ?>
		<?php
		if ( ! empty( $cw_args['search'] ) ) {
			get_search_form();
		}
		?>
	</div>
</section>
