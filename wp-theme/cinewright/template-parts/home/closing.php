<?php
/**
 * Front page closing band: the captured heading and the call to action.
 *
 * @package cinewright
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}
cw_closing(
	array(
		'heading' => cw_home_text( 'cw_closing_title' ),
		'lede'    => cw_home_text( 'cw_closing_lede' ),
	)
);
