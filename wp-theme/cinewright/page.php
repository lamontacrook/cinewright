<?php
/**
 * Default page: page head, body and closing band. A password-protected page shows the title and
 * WordPress's password form only (the_content() prints the form until the visitor enters the password).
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
	// A locked page shows the title and the password form only.
	if ( ! $cw_locked ) {
		cw_closing( array( 'heading' => cw_closing_heading() ) );
	}
endwhile;

get_footer();
