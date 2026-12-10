<?php
/**
 * Not found: the one h1, a short line, and links home and to the calendar. WordPress sends the 404 status.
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
			<p><a class="text-link" href="<?php echo esc_url( wp_make_link_relative( home_url( '/calendar/' ) ) ); ?>"><?php esc_html_e( 'See the calendar', 'cinewright' ); ?></a></p>
		</div>
	</div>
</section>
<?php
get_footer();
