'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    // Add vertical column
    await queryInterface.addColumn('Applications', 'businessUnit', {
      type: Sequelize.STRING,
      allowNull: true,
    });
    await queryInterface.addColumn('Applications', 'vertical', {
      type: Sequelize.STRING,
      allowNull: true,
    });
  },
  down: async (queryInterface: any, Sequelize: any) => {
    // Remove vertical column
    await queryInterface.removeColumn('Applications', 'businessUnit');
    await queryInterface.removeColumn('Applications', 'vertical');
  },
};
