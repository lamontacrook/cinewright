<?php
/**
 * Call to action: the primary link (a text message) and a secondary link (Contact).
 * Which one looks like the button depends on the device; see shell.css.
 *
 * @package cinewright
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}
$cw_primary   = cw_primary_cta();
$cw_secondary = cw_secondary_cta();
?>
<div class="cw-cta">
	<a class="cw-cta__primary" href="<?php echo esc_url( $cw_primary['url'], cw_cta_protocols() ); ?>"><?php echo esc_html( $cw_primary['label'] ); ?></a>
	<a class="cw-cta__secondary" href="<?php echo esc_url( $cw_secondary['url'], cw_cta_protocols() ); ?>"><?php echo esc_html( $cw_secondary['label'] ); ?></a>
</div>
