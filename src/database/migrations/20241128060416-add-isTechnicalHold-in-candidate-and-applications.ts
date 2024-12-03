'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface: any, Sequelize: any) {
    // Adding isTechnicalHold to Candidates table
    await queryInterface.addColumn('Candidates', 'isTechnicalHold', {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    });

    // Adding isTechnicalHold to Applications table
    await queryInterface.addColumn('Applications', 'isTechnicalHold', {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    });
  },

  async down(queryInterface: any, Sequelize: any) {
    // Removing isTechnicalHold from Candidates table
    await queryInterface.removeColumn('Candidates', 'isTechnicalHold');

    // Removing isTechnicalHold from Applications table
    await queryInterface.removeColumn('Applications', 'isTechnicalHold');
  },
};
