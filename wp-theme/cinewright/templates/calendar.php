<?php
/**
 * Template Name: Calendar
 *
 * The workshop calendar: the page head, the page's own content when it has any, upcoming workshops and
 * past workshops as lists of workshop cards. With nothing upcoming the page says so and offers the
 * call to action; it never prints an empty list. No plugin is involved.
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
	if ( $cw_locked || '' !== trim( (string) get_the_content() ) ) :
		?>
	<section data-section="body" class="body">
		<div class="wrap">
			<div class="entry-content">
				<?php the_content(); ?>
			</div>
		</div>
	</section>
		<?php
	endif;
	if ( $cw_locked ) {
		continue;
	}
	$cw_upcoming = cw_get_workshops( 'upcoming' );
	// Past workshops: newest first, those without a date last.
	$cw_past     = cw_get_workshops( 'past' );
	$cw_dated    = array();
	$cw_undated  = array();
	foreach ( $cw_past as $cw_workshop ) {
		if ( '' === cw_sanitize_date( get_post_meta( $cw_workshop->ID, '_cw_start_date', true ) ) ) {
			$cw_undated[] = $cw_workshop;
		} else {
			$cw_dated[] = $cw_workshop;
		}
	}
	$cw_past = array_merge( array_reverse( $cw_dated ), $cw_undated );
	?>
	<section data-section="upcoming-workshops" data-state="<?php echo $cw_upcoming ? 'list' : 'empty'; ?>" class="body" aria-labelledby="upcoming-title">
		<div class="wrap workshop-block">
			<h2 id="upcoming-title"><?php esc_html_e( 'Upcoming', 'cinewright' ); ?></h2>
			<?php if ( $cw_upcoming ) : ?>
				<ul class="workshop-list">
					<?php
					foreach ( $cw_upcoming as $cw_workshop ) {
						get_template_part( 'template-parts/workshop-card', null, array( 'post_id' => $cw_workshop->ID ) );
					}
					?>
				</ul>
			<?php else : ?>
				<p data-section="upcoming-empty"><?php esc_html_e( 'No workshops are listed yet.', 'cinewright' ); ?></p>
				<?php get_template_part( 'template-parts/cta', null, array( 'class' => 'closing__actions' ) ); ?>
			<?php endif; ?>
		</div>
	</section>
	<?php if ( $cw_past ) : ?>
	<section data-section="past-workshops" class="body" aria-labelledby="past-title">
		<div class="wrap workshop-block">
			<h2 id="past-title"><?php esc_html_e( 'Past', 'cinewright' ); ?></h2>
			<ul class="workshop-list">
				<?php
				foreach ( $cw_past as $cw_workshop ) {
					get_template_part( 'template-parts/workshop-card', null, array( 'post_id' => $cw_workshop->ID ) );
				}
				?>
			</ul>
		</div>
	</section>
	<?php endif; ?>
	<?php
endwhile;

get_footer();
