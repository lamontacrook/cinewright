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
?>
<section class="section">
	<div class="wrap">
		<div class="page-header">
			<h1 class="page-title"><?php esc_html_e( 'Page not found', 'cinewright' ); ?></h1>
		</div>
		<div class="entry-content">
			<p><?php esc_html_e( 'That page does not exist or has moved.', 'cinewright' ); ?></p>
			<p><a class="text-link" href="<?php echo esc_url( home_url( '/' ) ); ?>"><?php esc_html_e( 'Go to the home page', 'cinewright' ); ?></a></p>
		</div>
	</div>
</section>
<?php
get_footer();
