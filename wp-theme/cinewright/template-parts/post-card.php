<?php
/**
 * A post in a list, for the current post in the loop. Without a featured image it
 * gets `post-card--no-thumb`. The caller wraps cards in `.post-list`.
 *
 * @package cinewright
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}
$cw_thumb = has_post_thumbnail() && ! post_password_required() ? cw_img( (int) get_post_thumbnail_id(), 'cw-card', array( 'alt' => '', 'sizes' => '(min-width: 1024px) 480px, 100vw' ) ) : '';
cw_require_css( 'cards', 'template-parts/post-card' );
?>
<article <?php post_class( 'post-card' . ( '' === $cw_thumb ? ' post-card--no-thumb' : '' ) ); ?>>
	<?php if ( '' !== $cw_thumb ) : ?>
		<div class="post-card__thumb" data-section="post-thumbnail"><?php echo $cw_thumb; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?></div>
	<?php endif; ?>
	<div class="post-card__body">
		<h2><a href="<?php the_permalink(); ?>" rel="bookmark"><?php the_title(); ?></a></h2>
		<p class="meta"><time datetime="<?php echo esc_attr( get_the_date( 'c' ) ); ?>"><?php echo esc_html( get_the_date() ); ?></time></p>
		<?php if ( ! post_password_required() ) : ?>
			<p class="post-card__excerpt"><?php echo esc_html( wp_strip_all_tags( get_the_excerpt() ) ); ?></p>
		<?php endif; ?>
		<a class="text-link post-card__more" href="<?php the_permalink(); ?>"><?php esc_html_e( 'Continue reading', 'cinewright' ); ?><span class="screen-reader-text"> <?php the_title(); ?></span></a>
	</div>
</article>
