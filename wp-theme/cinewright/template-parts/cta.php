<?php
/**
 * Call to action: the primary link (a text message) and a secondary link (Contact). A paragraph of
 * links, so the heading above it never labels an empty section.
 * Which one looks like the button depends on the device; see shell.css.
 *
 * Args: class (extra class for the wrapper), past (bool): a past offer sends the visitor to
 * the calendar with a button and keeps Contact as a text link.
 *
 * @package cinewright
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}
$cw_args      = isset( $args ) && is_array( $args ) ? $args : array();
$cw_primary   = cw_primary_cta();
$cw_secondary = cw_secondary_cta();
$cw_class     = 'cw-cta' . ( ! empty( $cw_args['class'] ) ? ' ' . $cw_args['class'] : '' );
if ( ! empty( $cw_args['past'] ) ) :
	?>
<p class="<?php echo esc_attr( $cw_class ); ?>">
	<a class="btn btn--lg" href="<?php echo esc_url( wp_make_link_relative( home_url( '/calendar/' ) ) ); ?>"><?php esc_html_e( 'See the calendar', 'cinewright' ); ?></a>
	<a class="text-link" href="<?php echo esc_url( $cw_secondary['url'], cw_cta_protocols() ); ?>"><?php echo esc_html( $cw_secondary['label'] ); ?></a>
</p>
<?php else : ?>
<p class="<?php echo esc_attr( $cw_class ); ?>">
	<a class="cw-cta__primary" href="<?php echo esc_url( $cw_primary['url'], cw_cta_protocols() ); ?>"><?php echo esc_html( $cw_primary['label'] ); ?></a>
	<a class="cw-cta__secondary" href="<?php echo esc_url( $cw_secondary['url'], cw_cta_protocols() ); ?>"><?php echo esc_html( $cw_secondary['label'] ); ?></a>
</p>
<?php endif; ?>
