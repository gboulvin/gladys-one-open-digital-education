# ONE / Open Digital Education

School portal for primary schools in France: liaison book (cahier de liaison), messages and agenda, read from the ONE / Open Digital Education platform. Cloud only.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **ONE / Open Digital Education** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Open the **Configuration** tab and fill in:

- **Portal address**: the address of your school portal, starting with `https://`.
- **Login** and **Password**: those of the parent account. The password is stored by Gladys and never written to the logs.
- **Refresh interval**: how often the portal is read (5 minutes minimum, 15 by default).

Click **Test the connection**: a success message shows the unread counters.

## Usage

Create the **ONE school portal** device from the discovery tab. It has four read-only values: unread messages, unread liaison words, events today and the next agenda event.

## Scenes and dashboards

- **Triggers**: _New liaison word_ (filter by author; variables: title, author, date) and _New unread message_ (variable: unread count). The words already present at startup do not fire.
- **Action**: _Refresh school data_ reads the portal now and returns the three counters.
- **Widget**: _School overview_ shows live counters, the next events and a refresh button.

## Good to know

The platform is read through the same web pages as the parent site. Schools do not all enable every application: a missing one simply counts as zero. If the portal refuses the login, the connection badge turns red.
