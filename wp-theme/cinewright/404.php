<?php
/**
 * Not found.
 *
 * @package cinewright
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}
get_header();
cw_page_head( array( 'title' => __( 'Page not found', 'cinewright' ) ) );
?>
<section data-section="body" class="body">
	<div class="wrap">
		<div class="entry-content">
			<p><?php esc_html_e( 'That page does not exist or has moved.', 'cinewright' ); ?></p>
			<p><a class="text-link" href="<?php echo esc_url( home_url( '/' ) ); ?>"><?php esc_html_e( 'Go to the home page', 'cinewright' ); ?></a></p>
		</div>
	</div>
</section>
<?php
get_footer();
