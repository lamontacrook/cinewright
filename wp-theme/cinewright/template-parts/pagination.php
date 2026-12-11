<?php
/**
 * Page links for an archive. Args: query (WP_Query, default the main query).
 * Prints nothing when there is one page or none.
 *
 * @package cinewright
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}
$cw_args  = isset( $args ) && is_array( $args ) ? $args : array();
$cw_query = isset( $cw_args['query'] ) && $cw_args['query'] instanceof WP_Query ? $cw_args['query'] : $GLOBALS['wp_query'];
$cw_total = (int) $cw_query->max_num_pages;
if ( $cw_total < 2 ) {
	return;
}
$cw_links = paginate_links(
	array(
		'total'              => $cw_total,
		'current'            => max( 1, (int) $cw_query->get( 'paged' ), (int) get_query_var( 'paged' ) ),
		'mid_size'           => 1,
		'type'               => 'array',
		'prev_text'          => __( 'Previous', 'cinewright' ),
		'next_text'          => __( 'Next', 'cinewright' ),
		'before_page_number' => '<span class="screen-reader-text">' . esc_html__( 'Page', 'cinewright' ) . ' </span>',
	)
);
if ( empty( $cw_links ) ) {
	return;
}
cw_require_css( 'cards', 'template-parts/pagination' );
?>
<nav data-section="pagination" class="pagination" aria-label="<?php esc_attr_e( 'Pagination', 'cinewright' ); ?>">
	<div class="wrap">
		<ul>
			<?php foreach ( $cw_links as $cw_link ) : ?>
				<li><?php echo $cw_link; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- core markup. ?></li>
			<?php endforeach; ?>
		</ul>
	</div>
</nav>
