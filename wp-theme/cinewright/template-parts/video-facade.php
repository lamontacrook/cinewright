<?php
/**
 * A video link in the embed wrapper. Args: url, poster_id (attachment id), title.
 *
 * @package cinewright
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}
$cw_args = isset( $args ) && is_array( $args ) ? $args : array();
echo cw_video_facade( (string) ( $cw_args['url'] ?? '' ), (int) ( $cw_args['poster_id'] ?? 0 ), (string) ( $cw_args['title'] ?? '' ) ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- escaped in cw_video_facade().
