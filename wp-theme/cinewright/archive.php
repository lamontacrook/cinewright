<?php
/**
 * Category, tag, date and author archives: the archive name, the term description as the summary,
 * then the post list.
 *
 * @package cinewright
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}
get_header();
cw_page_head( array( 'summary' => cw_archive_summary() ) );
get_template_part( 'template-parts/post-list' );
get_footer();
