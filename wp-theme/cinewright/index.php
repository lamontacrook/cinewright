<?php
/**
 * Fallback template: the blog and any singular content without a template of its own.
 * Archives and search have their own templates; all of them share template-parts/post-list.php.
 *
 * @package cinewright
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}
if ( is_singular() ) {
	require __DIR__ . '/page.php';
	return;
}
get_header();
cw_page_head( array( 'summary' => cw_archive_summary() ) );
get_template_part( 'template-parts/post-list', null, array( 'search' => is_search() ) );
get_footer();
