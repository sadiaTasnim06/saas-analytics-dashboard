"use client"

import {
  Avatar,
  Badge,
  Button,
  Card,
  Drawer,
  Field,
  Heading,
  HStack,
  Input,
  Menu,
  NativeSelect,
  Skeleton,
  Stack,
  Table,
  Text,
} from "@chakra-ui/react"
import { ColorModeButton } from "@/theme/color-mode"
import { toaster } from "@/theme/toaster"

export function DesignPreview() {
  return (
    <Stack gap="8" maxW="4xl" mx="auto" px="6" py="8">
      <HStack justify="space-between" align="start" gap="4">
        <Stack gap="1">
          <Heading size="lg">Design system</Heading>
          <Text color="fg.muted">
            Temporary preview of the shared controls in the active color mode.
          </Text>
        </Stack>
        <ColorModeButton />
      </HStack>

      <HStack gap="3" wrap="wrap">
        <Button colorPalette="brand">Primary action</Button>
        <Button variant="outline">Secondary action</Button>
        <Badge colorPalette="brand">Active</Badge>
        <Badge>Draft</Badge>
        <Avatar.Root>
          <Avatar.Fallback name="Ada Lovelace" />
        </Avatar.Root>
      </HStack>

      <Card.Root>
        <Card.Header>
          <Card.Title>Sample card</Card.Title>
          <Card.Description>
            Cards hold a title and supporting text.
          </Card.Description>
        </Card.Header>
        <Card.Body>
          <Text>Body content sits inside the card.</Text>
        </Card.Body>
      </Card.Root>

      <Stack gap="4" maxW="sm">
        <Field.Root>
          <Field.Label>Email</Field.Label>
          <Input placeholder="ada@northstar.dev" />
          <Field.HelperText>Used later for the login form.</Field.HelperText>
        </Field.Root>
        <Field.Root>
          <Field.Label>Plan</Field.Label>
          <NativeSelect.Root>
            <NativeSelect.Field defaultValue="growth">
              <option value="starter">Starter</option>
              <option value="growth">Growth</option>
              <option value="scale">Scale</option>
            </NativeSelect.Field>
            <NativeSelect.Indicator />
          </NativeSelect.Root>
        </Field.Root>
      </Stack>

      <Table.Root>
        <Table.Header>
          <Table.Row>
            <Table.ColumnHeader>Name</Table.ColumnHeader>
            <Table.ColumnHeader>Status</Table.ColumnHeader>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          <Table.Row>
            <Table.Cell>Ada Lovelace</Table.Cell>
            <Table.Cell>Active</Table.Cell>
          </Table.Row>
          <Table.Row>
            <Table.Cell>Grace Hopper</Table.Cell>
            <Table.Cell>Paused</Table.Cell>
          </Table.Row>
        </Table.Body>
      </Table.Root>

      <Stack gap="2" maxW="xs">
        <Text>Loading placeholder</Text>
        <Skeleton height="4" />
        <Skeleton height="4" width="70%" />
      </Stack>

      <HStack gap="3" wrap="wrap">
        <Menu.Root>
          <Menu.Trigger asChild>
            <Button variant="outline">Open menu</Button>
          </Menu.Trigger>
          <Menu.Positioner>
            <Menu.Content>
              <Menu.Item value="profile">Profile</Menu.Item>
              <Menu.Item value="settings">Settings</Menu.Item>
            </Menu.Content>
          </Menu.Positioner>
        </Menu.Root>

        <Drawer.Root>
          <Drawer.Trigger asChild>
            <Button variant="outline">Open drawer</Button>
          </Drawer.Trigger>
          <Drawer.Backdrop />
          <Drawer.Positioner>
            <Drawer.Content>
              <Drawer.Header>
                <Drawer.Title>Drawer</Drawer.Title>
              </Drawer.Header>
              <Drawer.Body>
                <Text>Side panels will use this drawer.</Text>
              </Drawer.Body>
              <Drawer.Footer>
                <Drawer.ActionTrigger asChild>
                  <Button variant="outline">Close</Button>
                </Drawer.ActionTrigger>
              </Drawer.Footer>
            </Drawer.Content>
          </Drawer.Positioner>
        </Drawer.Root>

        <Button
          variant="outline"
          onClick={() =>
            toaster.create({
              title: "Toast is working",
              description: "This confirms the notification surface.",
              type: "info",
              closable: true,
            })
          }
        >
          Show toast
        </Button>
      </HStack>
    </Stack>
  )
}
