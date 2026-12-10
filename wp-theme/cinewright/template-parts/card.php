<?php
/**
 * A link card: `li.card`, so the caller wraps cards in `ul.cards`.
 * Args: title (required), url, image_id (Media Library), text.
 * The whole card is clickable through the heading link.
 *
 * @package cinewright
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}
$cw_args  = isset( $args ) && is_array( $args ) ? $args : array();
$cw_title = isset( $cw_args['title'] ) ? trim( (string) $cw_args['title'] ) : '';
if ( '' === $cw_title ) {
	return;
}
cw_require_css( 'cards', 'template-parts/card' );
$cw_image = cw_img( (int) ( $cw_args['image_id'] ?? 0 ), 'cw-card', array( 'alt' => '', 'sizes' => '(min-width: 1024px) 380px, (min-width: 640px) 45vw, 100vw' ) );
$cw_url   = isset( $cw_args['url'] ) ? (string) $cw_args['url'] : '';
$cw_text  = isset( $cw_args['text'] ) ? trim( (string) $cw_args['text'] ) : '';
?>
<li class="card">
	<?php if ( '' !== $cw_image ) : ?>
		<div class="card__frame"><?php echo $cw_image; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?></div>
	<?php endif; ?>
	<h3>
		<?php if ( '' !== $cw_url ) : ?>
			<a href="<?php echo esc_url( $cw_url ); ?>"><?php echo esc_html( $cw_title ); ?></a>
		<?php else : ?>
			<?php echo esc_html( $cw_title ); ?>
		<?php endif; ?>
	</h3>
	<?php if ( '' !== $cw_text ) : ?>
		<p><?php echo esc_html( $cw_text ); ?></p>
	<?php endif; ?>
</li>
