<?php
/**
 * The loop of the blog, archives and search: a list of post cards with pagination, or the empty state.
 * Args: search (bool): results come with a search form above the list, and the empty state holds the form.
 *
 * @package cinewright
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}
$cw_args   = isset( $args ) && is_array( $args ) ? $args : array();
$cw_search = ! empty( $cw_args['search'] );
if ( have_posts() ) :
	if ( $cw_search ) :
		?>
	<section data-section="search" class="body">
		<div class="wrap"><?php get_search_form(); ?></div>
	</section>
		<?php
	endif;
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
	get_template_part(
		'template-parts/empty-state',
		null,
		array(
			'search'  => $cw_search,
			'heading' => $cw_search ? __( 'Nothing matched your search.', 'cinewright' ) : '',
			'text'    => $cw_search ? __( 'Try a different word.', 'cinewright' ) : '',
		)
	);
endif;
