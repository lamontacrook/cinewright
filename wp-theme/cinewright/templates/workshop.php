<?php
/**
 * Template Name: Workshop
 *
 * Workshop page: the title, the one-sentence summary and the facts come first, then the
 * owner's block content (instructor, itinerary, policies, video, testimonials are ordinary
 * blocks), then the closing band. A locked password-protected workshop shows the title and
 * WordPress's password form only: no meta is read for it.
 *
 * @package cinewright
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}
get_header();

while ( have_posts() ) :
	the_post();
	$cw_id     = (int) get_the_ID();
	$cw_locked = post_password_required( $cw_id );
	$cw_image  = ( ! $cw_locked && has_post_thumbnail() ) ? (int) get_post_thumbnail_id() : 0;
	$cw_facts  = $cw_locked ? array() : cw_workshop_facts( $cw_id );
	$cw_past   = ! $cw_locked && cw_workshop_is_past( $cw_id );
	cw_page_head(
		array(
			'variant'       => $cw_image ? 'media' : 'type',
			'image_id'      => $cw_image,
			'summary'       => isset( $cw_facts['summary'] ) ? (string) $cw_facts['summary'] : '',
			'label_past'    => $cw_past,
			'facts_post_id' => $cw_id,
		)
	);
	?>
	<section data-section="body" class="body">
		<div class="wrap">
			<div class="entry-content" data-reveal>
				<?php the_content(); ?>
			</div>
		</div>
	</section>
	<?php
	cw_closing(
		array(
			'heading' => cw_closing_heading(),
			'past'    => $cw_past,
		)
	);
endwhile;

get_footer();
