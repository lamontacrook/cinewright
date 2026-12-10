<?php
/**
 * Default page. Password-protected pages go through the_content(), which prints
 * WordPress's password form until the visitor enters the password.
 *
 * @package cinewright
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}
get_header();
?>
<?php
while ( have_posts() ) :
	the_post();
	?>
	<article <?php post_class( 'section' ); ?>>
		<div class="wrap">
			<div class="page-header">
				<?php the_title( '<h1 class="page-title">', '</h1>' ); ?>
			</div>
			<div class="entry-content">
				<?php the_content(); ?>
			</div>
		</div>
	</article>
	<?php
endwhile;

get_footer();
