<?php
/**
 * Front page panels that answer the first-time visitor: three linked panels, each with an optional
 * Media Library photo (a type-only frame without one).
 *
 * @package cinewright
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}
$cw_photos = cw_home_images( 'cw_panel_image', 3, 'cw_panel_images' );
?>
<section data-section="what-is-a-cinewright" class="first-timer">
	<div class="wrap panels">
		<?php
		for ( $cw_n = 1; $cw_n <= 3; $cw_n++ ) :
			$cw_title = cw_home_text( "cw_panel_{$cw_n}_title" );
			$cw_text  = cw_home_text( "cw_panel_{$cw_n}_text" );
			$cw_url   = esc_url( cw_home_text( "cw_panel_{$cw_n}_url" ) );
			$cw_photo = $cw_photos[ $cw_n ] ?? 0;
			?>
			<article class="panel panel--<?php echo (int) $cw_n; ?>" data-reveal>
				<div class="panel__frame">
					<?php
					echo cw_img( // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
						$cw_photo,
						'cw-card',
						array(
							'alt'   => '',
							'sizes' => '(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw',
						)
					);
					?>
					<h2 class="panel__title">
						<?php if ( '' !== $cw_url ) : ?>
							<a href="<?php echo $cw_url; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- escaped above. ?>"><?php echo esc_html( $cw_title ); ?></a>
						<?php else : ?>
							<?php echo esc_html( $cw_title ); ?>
						<?php endif; ?>
					</h2>
				</div>
				<?php if ( '' !== $cw_text ) : ?>
					<p><?php echo esc_html( $cw_text ); ?></p>
				<?php endif; ?>
			</article>
		<?php endfor; ?>
	</div>
</section>
