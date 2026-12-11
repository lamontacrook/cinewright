<?php
/**
 * Site footer: call to action, footer menu, copyright and social links.
 *
 * @package cinewright
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}
$cw_org = cw_org();
?>
</main>

<footer class="site-footer">
	<div class="wrap">
		<div class="site-footer__cta">
			<?php get_template_part( 'template-parts/cta' ); ?>
		</div>
		<div class="site-footer__in">
			<p class="site-footer__copy">
				<?php
				/* translators: %s: organisation name. */
				echo esc_html( sprintf( __( '© Copyright - %s', 'cinewright' ), $cw_org['name'] ) );
				?>
			</p>
			<?php if ( has_nav_menu( 'footer' ) ) : ?>
				<nav aria-label="<?php esc_attr_e( 'Footer', 'cinewright' ); ?>">
					<?php
					wp_nav_menu(
						array(
							'theme_location' => 'footer',
							'container'      => false,
							'depth'          => 1,
							'items_wrap'     => '<ul class="nav-list">%3$s</ul>',
						)
					);
					?>
				</nav>
			<?php endif; ?>
			<ul class="list-plain site-footer__social">
				<?php if ( $cw_org['facebook'] ) : ?>
					<li><a class="text-link" href="<?php echo esc_url( $cw_org['facebook'] ); ?>"><?php esc_html_e( 'Facebook', 'cinewright' ); ?></a></li>
				<?php endif; ?>
				<?php if ( $cw_org['instagram'] ) : ?>
					<li><a class="text-link" href="<?php echo esc_url( $cw_org['instagram'] ); ?>"><?php esc_html_e( 'Instagram', 'cinewright' ); ?></a></li>
				<?php endif; ?>
			</ul>
		</div>
	</div>
</footer>
<?php wp_footer(); ?>
</body>
</html>
