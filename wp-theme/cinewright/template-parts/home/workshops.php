<?php
/**
 * Front page workshop list: every upcoming workshop as a card with its stored facts or placeholders.
 * With none upcoming, the most recent workshops as brief cards (photo, name, one placeholder for the dates).
 * With no workshops at all, the heading and the call to action stay and no empty list is printed.
 *
 * @package cinewright
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}
$cw_list      = cw_home_workshops();
$cw_workshops = $cw_list['posts'];
$cw_intro     = cw_home_text( 'cw_workshops_intro' );
?>
<section id="workshops" data-section="upcoming-workshops" class="workshops" aria-labelledby="workshops-title">
	<div class="wrap">
		<div class="workshops__head" data-reveal>
			<h2 id="workshops-title" class="h-section"><a href="<?php echo esc_url( cw_home_path( '/calendar/' ) ); ?>"><?php echo esc_html( cw_home_text( 'cw_workshops_title' ) ); ?></a></h2>
			<?php if ( '' !== $cw_intro ) : ?>
				<p><?php echo esc_html( $cw_intro ); ?></p>
			<?php endif; ?>
		</div>
		<?php if ( $cw_workshops ) : ?>
			<ul class="workshop-list" data-reveal>
				<?php
				foreach ( $cw_workshops as $cw_workshop ) {
					get_template_part(
						'template-parts/workshop-card',
						null,
						array(
							'post_id' => $cw_workshop->ID,
							'brief'   => $cw_list['recent'],
						)
					);
				}
				?>
			</ul>
		<?php else : ?>
			<?php get_template_part( 'template-parts/cta' ); ?>
		<?php endif; ?>
	</div>
</section>
