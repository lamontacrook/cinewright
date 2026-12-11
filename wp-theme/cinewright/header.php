<?php
/**
 * Site header: skip link, brand, navigation. Opens <main id="main">.
 *
 * @package cinewright
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}
$cw_org = cw_org();
?><!DOCTYPE html>
<html <?php language_attributes(); ?>>
<head>
<meta charset="<?php bloginfo( 'charset' ); ?>">
<meta name="viewport" content="width=device-width, initial-scale=1">
<script>document.documentElement.classList.add("js")</script>
<?php wp_head(); ?>
</head>
<body <?php body_class( 'surface-dark' ); ?>>
<?php wp_body_open(); ?>
<a class="screen-reader-text skip-link" href="#main"><?php esc_html_e( 'Skip to content', 'cinewright' ); ?></a>

<header class="site-header">
	<div class="wrap site-header__in">
		<?php if ( has_custom_logo() ) : ?>
			<?php echo get_custom_logo(); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- core markup. ?>
		<?php else : ?>
			<a class="brand" href="<?php echo esc_url( home_url( '/' ) ); ?>" rel="home"><img src="<?php echo esc_url( get_theme_file_uri( 'assets/img/logo.webp' ) ); ?>" alt="<?php echo esc_attr( $cw_org['name'] ); ?>" width="512" height="258"<?php echo cw_logo_is_priority() ? ' fetchpriority="high"' : ''; ?> loading="eager"></a>
		<?php endif; ?>
		<details class="nav-menu">
			<summary class="nav-menu__toggle"><?php esc_html_e( 'Menu', 'cinewright' ); ?></summary>
			<nav aria-label="<?php esc_attr_e( 'Main', 'cinewright' ); ?>">
				<?php cw_primary_nav(); ?>
			</nav>
		</details>
	</div>
</header>

<main id="main" tabindex="-1">
