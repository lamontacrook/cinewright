<?php
/**
 * A blog post: the page head (date and category as the eyebrow, the featured image behind the title),
 * the content, links to the previous and next post, and the closing band. A locked post shows the title
 * and WordPress's password form only.
 *
 * @package cinewright
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}
get_header();

while ( have_posts() ) :
	the_post();
	$cw_locked   = post_password_required();
	$cw_image    = ( ! $cw_locked && has_post_thumbnail() ) ? (int) get_post_thumbnail_id() : 0;
	$cw_eyebrow  = '';
	if ( ! $cw_locked ) {
		$cw_cats    = wp_list_pluck( array_filter( (array) get_the_category(), static fn( $t ) => (int) $t->term_id !== (int) get_option( 'default_category' ) ), 'name' );
		$cw_cats    = array_values( $cw_cats );
		$cw_eyebrow = implode( ' · ', array_filter( array( get_the_date(), $cw_cats ? $cw_cats[0] : '' ) ) );
	}
	cw_page_head(
		array(
			'variant'  => $cw_image ? 'media' : 'type',
			'image_id' => $cw_image,
			'eyebrow'  => $cw_eyebrow,
		)
	);
	?>
	<section data-section="body" class="body">
		<div class="wrap">
			<div class="entry-content">
				<?php the_content(); ?>
			</div>
		</div>
	</section>
	<?php
	if ( ! $cw_locked ) {
		$cw_prev = get_previous_post();
		$cw_next = get_next_post();
		if ( $cw_prev || $cw_next ) :
			?>
	<nav data-section="post-nav" class="post-nav" aria-label="<?php esc_attr_e( 'Post navigation', 'cinewright' ); ?>">
		<div class="wrap post-nav__in">
			<?php if ( $cw_prev ) : ?>
				<a class="post-nav__link post-nav__link--prev" href="<?php echo esc_url( get_permalink( $cw_prev ) ); ?>" rel="prev"><span class="post-nav__label"><?php esc_html_e( 'Previous', 'cinewright' ); ?></span><span class="post-nav__title"><?php echo esc_html( get_the_title( $cw_prev ) ); ?></span></a>
			<?php endif; ?>
			<?php if ( $cw_next ) : ?>
				<a class="post-nav__link post-nav__link--next" href="<?php echo esc_url( get_permalink( $cw_next ) ); ?>" rel="next"><span class="post-nav__label"><?php esc_html_e( 'Next', 'cinewright' ); ?></span><span class="post-nav__title"><?php echo esc_html( get_the_title( $cw_next ) ); ?></span></a>
			<?php endif; ?>
		</div>
	</nav>
			<?php
		endif;
		cw_closing( array( 'heading' => cw_closing_heading() ) );
	}
endwhile;

get_footer();
