<?php
/**
 * Default page: page head, body and closing band. Password-protected pages go through
 * the_content(), which prints WordPress's password form until the visitor enters the password.
 *
 * @package cinewright
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}
cw_page_css( 'content' );
get_header();

while ( have_posts() ) :
	the_post();
	$cw_image = has_post_thumbnail() ? (int) get_post_thumbnail_id() : 0;
	cw_page_head(
		array(
			'variant'  => $cw_image ? 'media' : 'type',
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
	cw_closing( array( 'heading' => cw_closing_heading() ) );
endwhile;

get_footer();
