<?php
/**
 * Front page hero: the one h1, a standfirst and the call to action over up to four photographs that
 * cross-fade with CSS only (see assets/css/home.css). With no photo it is a type-only hero on the slate.
 *
 * @package cinewright
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}
$cw_images     = cw_hero_images();
$cw_count      = count( $cw_images );
$cw_standfirst = cw_home_text( 'cw_hero_standfirst' );
$cw_link       = cw_home_text( 'cw_hero_link_label' );
?>
<section data-section="hero" class="hero<?php echo $cw_count ? '' : ' hero--type'; ?>" aria-labelledby="hero-title">
	<?php if ( $cw_count ) : ?>
		<div class="hero__media hero__media--<?php echo (int) $cw_count; ?>" aria-hidden="true">
			<?php
			foreach ( $cw_images as $cw_i => $cw_id ) {
				$cw_attr = array(
					'priority' => 0 === $cw_i,
					'alt'      => '',
					'class'    => 'hero__slide',
					'sizes'    => '100vw',
				);
				if ( $cw_i > 0 ) {
					// Later slides are lazy and low priority, so they do not compete with the first.
					$cw_attr['fetchpriority'] = 'low';
				}
				echo cw_img( $cw_id, 'cw-hero', $cw_attr ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
			}
			?>
		</div>
		<div class="hero__scrim" aria-hidden="true"></div>
	<?php endif; ?>
	<div class="wrap hero__text">
		<h1 id="hero-title"><?php echo esc_html( cw_home_text( 'cw_hero_title' ) ); ?></h1>
		<?php if ( '' !== $cw_standfirst ) : ?>
			<p class="summary"><?php echo esc_html( $cw_standfirst ); ?></p>
		<?php endif; ?>
		<div class="hero__actions">
			<?php get_template_part( 'template-parts/cta' ); ?>
			<?php if ( '' !== $cw_link ) : ?>
				<a class="text-link" href="#workshops"><?php echo esc_html( $cw_link ); ?></a>
			<?php endif; ?>
		</div>
	</div>
</section>
