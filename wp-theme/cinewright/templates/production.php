<?php
/**
 * Template Name: Production
 *
 * A film or production page. The featured image becomes the poster beside the title (the split page head);
 * without one the head is plain type. Facts about the film (release, runtime, festival) are ordinary
 * content in the body, not fields. A locked page shows the title and WordPress's password form only.
 *
 * @package cinewright
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}
get_header();

while ( have_posts() ) :
	the_post();
	$cw_locked = post_password_required();
	$cw_image  = ( ! $cw_locked && has_post_thumbnail() ) ? (int) get_post_thumbnail_id() : 0;
	cw_page_head(
		array(
			'variant'  => $cw_image ? 'split' : 'type',
			'image_id' => $cw_image,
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
		cw_closing( array( 'heading' => cw_closing_heading() ) );
	}
endwhile;

get_footer();
