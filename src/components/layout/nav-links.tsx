"use client"

import { Link, Stack } from "@chakra-ui/react"
import NextLink from "next/link"
import { usePathname } from "next/navigation"
import { Suspense } from "react"
import { isNavItemActive, navItems } from "@/components/layout/nav-items"

export function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <Suspense fallback={<NavLinkList pathname="" onNavigate={onNavigate} />}>
      <ActiveNavLinks onNavigate={onNavigate} />
    </Suspense>
  )
}

function ActiveNavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname()

  return <NavLinkList pathname={pathname} onNavigate={onNavigate} />
}

function NavLinkList({
  pathname,
  onNavigate,
}: {
  pathname: string
  onNavigate?: () => void
}) {
  return (
    <Stack asChild gap="1">
      <nav aria-label="Main">
        {navItems.map((item) => {
          const isActive = isNavItemActive(pathname, item.href)

          return (
            <Link
              key={item.href}
              asChild
              display="block"
              px="3"
              py="2"
              rounded="l2"
              fontWeight={isActive ? "semibold" : "medium"}
              bg={isActive ? "bg.muted" : "transparent"}
              _hover={{ bg: "bg.muted", textDecoration: "none" }}
            >
              <NextLink
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                onClick={onNavigate}
              >
                {item.label}
              </NextLink>
            </Link>
          )
        })}
      </nav>
    </Stack>
  )
}
