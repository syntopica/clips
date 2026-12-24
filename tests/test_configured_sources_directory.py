"""The converters read the instance's local file on top of its tracked one."""

import json

import pytest

from tests.chatgpt_tools_load import load
from tools.bootstrap.configured_sources_directory import configured_sources_directory


@pytest.fixture
def instance(tmp_path, monkeypatch):
    def write(tracked, local=None):
        (tmp_path / "syntopica.config.json").write_text(json.dumps(tracked), encoding="utf-8")
        if local is not None:
            (tmp_path / "syntopica.local.json").write_text(json.dumps(local), encoding="utf-8")
        monkeypatch.setenv("SYNTOPICA_DATA", str(tmp_path))
        return tmp_path

    return write


def test_the_local_file_wins(instance):
    data = instance({"brain": {"sources": "tracked"}}, {"brain": {"sources": "local"}})
    assert configured_sources_directory() == data / "local"


def test_a_local_file_about_something_else_changes_nothing(instance):
    data = instance({"brain": {"sources": "tracked"}}, {"clips": {"archive": "x"}})
    assert configured_sources_directory() == data / "tracked"


def test_the_mining_prompt_takes_the_owner_from_the_configuration(instance):
    mine = load("mine")
    instance({"newsletter": {"triageProfile": "Runs a bakery."}})
    assert mine.owner_profile() == " About the owner: Runs a bakery."
    instance({})
    assert mine.owner_profile() == ""
