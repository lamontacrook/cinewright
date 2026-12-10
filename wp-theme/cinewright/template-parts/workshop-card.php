<?php
/**
 * One workshop as a list item: `li.workshop-card`. The caller supplies only the `ul.workshop-list`.
 * Args: post_id (int, default current post).
 *
 * @package cinewright
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}
$cw_args    = isset( $args ) && is_array( $args ) ? $args : array();
$cw_post_id = isset( $cw_args['post_id'] ) ? (int) $cw_args['post_id'] : (int) get_the_ID();
$cw_facts   = cw_workshop_facts( $cw_post_id );
cw_require_css( 'workshop', 'template-parts/workshop-card' );
?>
<li class="workshop-card" data-section="workshop-card"<?php echo null !== $cw_facts['status'] ? ' data-status="' . esc_attr( $cw_facts['status'] ) . '"' : ''; ?>>
	<div class="workshop-card__when">
		<?php if ( 'past' === $cw_facts['status'] ) : ?>
			<p class="label-past" data-section="past-label"><?php esc_html_e( 'Past workshop', 'cinewright' ); ?></p>
		<?php endif; ?>
		<?php
		get_template_part(
			'template-parts/facts',
			null,
			array(
				'post_id' => $cw_post_id,
				'compact' => true,
			)
		);
		?>
	</div>
	<div class="workshop-card__body">
		<h3><a href="<?php echo esc_url( get_permalink( $cw_post_id ) ); ?>"><?php echo esc_html( get_the_title( $cw_post_id ) ); ?></a></h3>
		<?php if ( null !== $cw_facts['summary'] ) : ?>
			<p class="summary"><?php echo esc_html( $cw_facts['summary'] ); ?></p>
		<?php endif; ?>
	</div>
</li>
