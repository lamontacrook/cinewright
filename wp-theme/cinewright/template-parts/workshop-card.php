<?php
/**
 * One workshop as a list item: `li.workshop-card`. The caller supplies only the `ul.workshop-list`.
 * Args: post_id (int, default current post); brief (bool): name and photo with one placeholder for the dates, no
 * facts list and no past label (the front page's recent list).
 *
 * @package cinewright
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}
$cw_args    = isset( $args ) && is_array( $args ) ? $args : array();
$cw_post_id = isset( $cw_args['post_id'] ) ? (int) $cw_args['post_id'] : (int) get_the_ID();
$cw_brief   = ! empty( $cw_args['brief'] );
$cw_facts   = cw_workshop_facts( $cw_post_id );
$cw_thumb   = ! post_password_required( $cw_post_id ) ? cw_img( cw_workshop_image_id( $cw_post_id ), 'cw-card', array( 'alt' => '', 'sizes' => '(min-width: 1024px) 480px, 100vw' ) ) : '';
cw_require_css( 'workshop', 'template-parts/workshop-card' );
?>
<li class="workshop-card" data-section="workshop-card"<?php echo null !== $cw_facts['status'] ? ' data-status="' . esc_attr( $cw_facts['status'] ) . '"' : ''; ?>>
	<?php if ( '' !== $cw_thumb ) : ?>
		<div class="workshop-card__frame"><?php echo $cw_thumb; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?></div>
	<?php endif; ?>
	<div class="workshop-card__body">
		<?php if ( ! $cw_brief && 'past' === $cw_facts['status'] ) : ?>
			<p class="label-past" data-section="past-label"><?php esc_html_e( 'Past workshop', 'cinewright' ); ?></p>
		<?php endif; ?>
		<h3><a href="<?php echo esc_url( get_permalink( $cw_post_id ) ); ?>"><?php echo esc_html( get_the_title( $cw_post_id ) ); ?></a></h3>
		<?php if ( null !== $cw_facts['summary'] ) : ?>
			<p class="summary"><?php echo esc_html( $cw_facts['summary'] ); ?></p>
		<?php endif; ?>
		<?php
		if ( $cw_brief ) {
			echo cw_placeholder( 'date', __( 'Dates, place and price', 'cinewright' ) ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
		} else {
			get_template_part(
				'template-parts/facts',
				null,
				array(
					'post_id' => $cw_post_id,
					'compact' => true,
				)
			);
		}
		?>
	</div>
</li>
