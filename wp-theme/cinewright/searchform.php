<?php
/**
 * Search form: a label, a field and a button.
 *
 * @package cinewright
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}
$cw_id = wp_unique_id( 'search-field-' );
?>
<form role="search" method="get" class="search-form" action="<?php echo esc_url( home_url( '/' ) ); ?>">
	<div class="search-form__field">
		<label for="<?php echo esc_attr( $cw_id ); ?>"><?php esc_html_e( 'Search', 'cinewright' ); ?></label>
		<input type="search" id="<?php echo esc_attr( $cw_id ); ?>" name="s" value="<?php echo esc_attr( get_search_query( false ) ); ?>" autocomplete="off">
	</div>
	<button type="submit"><?php esc_html_e( 'Search', 'cinewright' ); ?></button>
</form>
