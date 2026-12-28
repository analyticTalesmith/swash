Feature: Build a social image
  A user gets a social image ready to post: the design-social-image skill settles the message, the platform sizes and
  whether it is one image or a carousel, writes one self-contained HTML page from the kit or an aesthetic, checks every
  canvas (its exact size with no spill, contrast, and the headline still readable once the image is shrunk to a
  thumbnail), and exports a PNG per canvas or carousel frame. The skill needs a Claude session, so the images are
  checked on the committed output of real runs. The thumbnail floor is the rule thumbnail-text-minimum.

  @integration @E.3
  Scenario: builds-social-images-at-each-size
    Given the committed output of one real design-social-image run
    When it is checked
    And it is exported
    Then there is a PNG for each canvas the medium names, at its exact size, and the headline passes at thumbnail size

  @integration @G.5
  Scenario: builds-a-carousel-that-reads-as-a-set
    Given the committed output of one real design-social-image run for a three-frame carousel
    When it is checked
    And it is exported
    Then there is a PNG for each frame at its exact size, each frame's headline passes at thumbnail size, and the frames share the fixed parts and differ in the rest
