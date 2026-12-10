<?php
/**
 * Fallback template: single posts, archives and the blog index.
 *
 * @package cinewright
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}
cw_page_css( 'content' );
get_header();
?>
<section class="section">
	<div class="wrap">
		<?php if ( ! is_singular() ) : ?>
			<div class="page-header">
				<h1 class="page-title">
					<?php
					if ( is_home() || is_front_page() ) {
						bloginfo( 'name' );
					} else {
						echo wp_kses_post( get_the_archive_title() );
					}
					?>
				</h1>
			</div>
		<?php endif; ?>
		<?php
		while ( have_posts() ) :
			the_post();
			?>
			<article <?php post_class( 'entry' ); ?>>
				<?php if ( is_singular() ) : ?>
					<div class="page-header"><?php the_title( '<h1 class="page-title">', '</h1>' ); ?></div>
					<div class="entry-content"><?php the_content(); ?></div>
				<?php else : ?>
					<h2 class="entry-title"><a href="<?php the_permalink(); ?>"><?php the_title(); ?></a></h2>
					<div class="entry-content"><?php the_excerpt(); ?></div>
				<?php endif; ?>
			</article>
		<?php endwhile; ?>
	</div>
</section>
<?php
get_footer();
