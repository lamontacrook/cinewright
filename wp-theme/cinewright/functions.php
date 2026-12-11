<?php
/**
 * Cinewright theme bootstrap. Loads inc/*.php files that exist; nothing else.
 *
 * @package cinewright
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

$cw_files = glob( __DIR__ . '/inc/*.php' );
if ( $cw_files ) {
	sort( $cw_files );
	foreach ( $cw_files as $cw_file ) {
		require_once $cw_file;
	}
}
unset( $cw_files, $cw_file );
