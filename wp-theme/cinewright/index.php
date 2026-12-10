<?php
/**
 * Fallback template: single posts (as a page), the blog, archives and search.
 * The CSS each one needs comes from cw_css_for_request().
 *
 * @package cinewright
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}
if ( is_singular() ) {
	require __DIR__ . '/page.php';
	return;
}
get_header();
cw_page_head(
	array(
		'summary' => is_search() ? get_search_query( false ) : '',
	)
);
if ( have_posts() ) :
	?>
	<section data-section="post-list" class="body" aria-label="<?php esc_attr_e( 'Posts', 'cinewright' ); ?>">
		<div class="wrap">
			<div class="post-list">
				<?php
				while ( have_posts() ) {
					the_post();
					get_template_part( 'template-parts/post-card' );
				}
				?>
			</div>
		</div>
	</section>
	<?php
	get_template_part( 'template-parts/pagination' );
else :
	get_template_part( 'template-parts/empty-state' );
endif;
get_footer();
