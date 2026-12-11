<?php
/**
 * Image output: new JPEG uploads are stored as WebP. The responsive markup helper, cw_img(), is in
 * inc/components.php. Sizes (cw-hero 1920, cw-card 800, cw-thumb 400) are registered in inc/setup.php;
 * with WordPress's own medium, medium_large, large and scaled sizes, every photo has at least four
 * srcset widths.
 *
 * @package cinewright
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

add_filter( 'image_editor_output_format', 'cw_image_output_format' );

/**
 * Writes JPEG uploads (and the sizes made from them) as WebP, when the server's image editor can.
 *
 * @param array $formats Map of source mime type to output mime type.
 * @return array
 */
function cw_image_output_format( $formats ): array {
	$formats = is_array( $formats ) ? $formats : array();
	if ( wp_image_editor_supports( array( 'mime_type' => 'image/webp' ) ) ) {
		$formats['image/jpeg'] = 'image/webp';
	}
	return $formats;
}

add_filter( 'wp_editor_set_quality', 'cw_image_quality', 10, 2 );

/**
 * WebP quality 72: visually close to the original at roughly half the bytes.
 *
 * @param int    $quality   Current quality.
 * @param string $mime_type Output mime type.
 */
function cw_image_quality( $quality, $mime_type = '' ): int {
	return 'image/webp' === $mime_type ? 72 : (int) $quality;
}
